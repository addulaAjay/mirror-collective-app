import { AppState } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

import type { ApiResponse } from '@types';
import {
  compressImageIfNeeded,
  compressVideoIfNeeded,
  createPosterThumbnail,
  unlinkQuietly,
} from '@utils/media/compress';
import type { RecipientUpdate } from '@utils/recipientForm';
import { uuidV4 } from '@utils/uuid';

import { BaseApiService } from './base';
import { ApiErrorHandler } from './errorHandler';
import {
  MULTIPART_THRESHOLD,
  getFileSize,
  uploadMediaMultipart,
} from './multipart';
import { withUploadLifecycle } from './uploadLifecycle';
import {
  UploadMetricsAccumulator,
  fireUploadTelemetry,
} from './uploadTelemetry';

/**
 * Strip the `file://` scheme from a local URI. react-native-blob-util's
 * `wrap()` wants a plain filesystem path; passing the scheme can produce
 * "file not found" errors on iOS.
 */
function stripFileScheme(uri: string): string {
  return uri.startsWith('file://') ? uri.replace(/^file:\/\//, '') : uri;
}

/**
 * Stage in the upload pipeline, reported via the optional onStage callback.
 * Lets the UI render a "Compressing video…" / "Uploading 42%…" / "Finalizing…"
 * label that reflects what's actually happening — replacing the all-purpose
 * "Saving…" spinner that hid 30s of compression time.
 */
export type UploadStage =
  | { type: 'compressing'; fraction: number }
  | { type: 'requesting_url' }
  | { type: 'uploading'; sent: number; total: number }
  | { type: 'finalizing' };

/**
 * Convert a failed ApiResponse of one data shape into a failed ApiResponse
 * of another. Used when an early step in a pipeline fails: we want to
 * propagate the error envelope but the caller's declared return type is
 * a different data type, so we strip `data` (which is `undefined` on
 * failure anyway) and re-typed the envelope.
 *
 * Safer than `as unknown as ApiResponse<T>` because it explicitly
 * narrows on `success === false` and drops the foreign `data` field.
 */
function forwardFailure<T>(failed: ApiResponse<unknown>): ApiResponse<T> {
  return { success: false, error: failed.error };
}

export interface CreateEchoRequest {
  title: string;
  category: string;
  echo_type: 'TEXT' | 'AUDIO' | 'VIDEO';
  recipient_id?: string;
  /**
   * Multi-recipient send. The backend fans out to one echo row per recipient,
   * sharing a `group_id` and the same S3 media. Additive — sending the
   * singular `recipient_id` still works unchanged. Capped at 50 server-side.
   */
  recipient_ids?: string[];
  guardian_id?: string;
  content?: string; // For text echoes
  release_date?: string; // ISO 8601 date string for scheduled release
  unlock_on_death?: boolean; // If true, echo is released when creator dies (verified by guardian)
  /** Optional cover note shown alongside the echo in the recipient's inbox. */
  letter_to_recipient?: string;
  /**
   * Suppress create-time auto-release. The Create-an-Echo flow uploads
   * attachments AFTER create, then releases explicitly — so the notification
   * email goes out once, with every attachment, and the resolved sender name.
   */
  defer_release?: boolean;
}

/**
 * Authoritative echo lifecycle state, mirrored from the backend `EchoStatus`
 * enum (src/app/models/echo.py).
 *
 * - DRAFT    — saved but not yet delivered. Recipient may be absent.
 * - LOCKED   — guardian-flow lock; awaits guardian release.
 * - RELEASED — delivered to recipient. Notification email sent.
 */
export type EchoStatus = 'DRAFT' | 'LOCKED' | 'RELEASED';

export type AttachmentType = 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE';

/**
 * A single media attachment on an echo. An echo carries a text `content`
 * plus zero or more attachments (photo / video / voice / file). `media_url`
 * and `thumb_url` come back presigned for direct playback/preview.
 */
export interface Attachment {
  attachment_id: string;
  type: AttachmentType;
  media_url: string;
  thumb_url?: string | null;
  mime_type?: string | null;
  size_bytes?: number | null;
  duration?: string | null;
  filename?: string | null;
  created_at?: string;
}

export interface EchoResponse {
  echo_id: string;
  /** Present only for a multi-recipient send — ties the sibling rows together. */
  group_id?: string;
  /** Every row the send produced. Absent for a single recipient. */
  echo_ids?: string[];
  recipient_count?: number;
  title: string;
  category: string;
  echo_type: 'TEXT' | 'AUDIO' | 'VIDEO';
  /** Media attachments (photo/video/voice/file) — present from the
   *  multi-attachment backend onward. Absent on older single-media rows. */
  attachments?: Attachment[];
  /** Backend lifecycle state — use this (not date heuristics) to drive UI. */
  status?: EchoStatus;
  created_at: string;
  media_url?: string;
  /**
   * Video-only: presigned URL for a poster JPEG extracted client-side
   * at upload time. Use as the thumbnail in list cards and as the
   * Video player's poster prop. Absent for audio / text / pre-PR6
   * video rows.
   */
  poster_url?: string;
  content?: string;
  recipient?: {
    recipient_id: string;
    name: string;
    email: string;
    motif?: string;
    profile_image_url?: string; // uploaded photo, shown in vault list
  };
  /** Present on inbox echoes — the user who created and sent the echo. */
  sender?: {
    user_id: string;
    name: string;
    email: string;
    motif?: string;
  };
  /**
   * User-chosen scheduled release timestamp (ISO 8601).
   * On inbox echoes this is aliased from the backend `release_date` field.
   * On vault echoes it's surfaced under the same name from PR 1 onwards.
   */
  release_date?: string;
  /** Timestamp when the echo transitioned to LOCKED via the guardian flow. */
  lock_date?: string;
  /** Optional cover note set on the recipient picker step. */
  letter_to_recipient?: string;
  /**
   * @deprecated Use `release_date` — `scheduled_at` is the inbox-side alias.
   * Kept for the EchoInboxScreen until PR 4 migrates it to `release_date`.
   */
  scheduled_at?: string;
}

export interface UploadUrlResponse {
  upload_url: string;
  media_url: string;
  /** Canonical S3 object key — pass to POST /finalize-media. */
  key: string;
  /** Bucket the upload lands in (informational; clients rarely need it). */
  bucket: string;
  expires_in: number;
}

export interface MultipartInitiateResponse {
  upload_id: string;
  key: string;
  bucket: string;
}

export interface MultipartPartUrlsResponse {
  part_urls: Array<{ part_number: number; url: string }>;
}

export interface Guardian {
  guardian_id: string;
  name: string;
  email: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
}

export interface Recipient {
  recipient_id: string;
  name: string;
  email: string;
  relationship?: string;
  motif?: string;
  profile_image_url?: string;
  created_at: string;
  has_shared_echoes?: boolean;
}

export interface CreateGuardianRequest {
  name: string;
  email: string;
}

export type { RecipientUpdate };

export interface CreateRecipientRequest {
  name: string;
  email: string;
  relationship?: string;
  motif?: string;
  profile_image_url?: string; // S3 URL after upload, not a local file:// URI
}

// ========== PAGINATION ==========
// The backend list endpoints (/api/echoes, /api/echoes/inbox, /api/recipients,
// /api/guardians) accept `?limit=&cursor=` and return `next_cursor` alongside
// `data`. We expose two flavors of each:
//   - `getXxx()` — returns the FULL list, loops through pages internally with
//                  a safety cap. Preserves the legacy contract so existing
//                  screens (which expect a full list) keep working.
//   - `getXxxPage({ limit, cursor })` — returns ONE page plus `nextCursor`,
//                  for future `FlatList.onEndReached` infinite-scroll
//                  migration.

/** Hard cap on pages a `getXxx()` (full-list) call will fetch. Prevents an
 *  unbounded loop if the backend's `next_cursor` is buggy. 200 pages × 100
 *  items/page = 20,000 items — well above any real-user scenario. */
const MAX_PAGES_FULL_FETCH = 200;

/**
 * Per-route timeout overrides for media-finalize calls. Both are well above
 * the default {@link API_CONFIG.TIMEOUT} (10 s) because the operations they
 * gate are bounded by S3 server-side work, not network — a tight timeout
 * would surface as "upload failed" to the user even though the bytes
 * landed successfully and S3 was simply busy.
 *
 * Scope: these timeouts apply to the BACKEND JSON call only. The actual
 * S3 PUT operations during a multipart upload run on
 * `react-native-blob-util`'s native transport (~60 s default per part),
 * which is independent of `API_CONFIG.TIMEOUT` and unaffected by these
 * constants.
 */

/** Time budget for `POST /echoes/:id/finalize-media`. Server work: HEAD on
 *  the S3 object + DDB write committing the canonical media_url. Typically
 *  <3 s, but cold S3 partitions or cross-AZ latency can push past 10 s. */
const FINALIZE_MEDIA_TIMEOUT_MS = 20_000;

/** Time budget for `POST /echoes/:id/multipart/complete`. Server-side
 *  CompleteMultipartUpload is O(parts) — a 2 GB / 400-part file can take
 *  5–10 s to assemble, a 5 GB / 1000-part file 10–15 s — plus the
 *  HeadObject + DDB write that runs afterward. */
const COMPLETE_MULTIPART_TIMEOUT_MS = 30_000;

/** Safe per-page size for the "fetch all" loop. The backend caps `limit` at
 *  100, so requesting 100 minimizes round-trips while staying inside the
 *  contract. */
const PAGE_SIZE_FULL_FETCH = 100;

export interface PageOpts {
  /** 1..100. Backend clamps to this range; sending 200 returns 100. */
  limit?: number;
  /** Opaque cursor from a previous page's `nextCursor`. `null`/`undefined` =
   *  first page. */
  cursor?: string | null;
}

export interface Page<T> {
  items: T[];
  /** `null` when the server has no more pages. */
  nextCursor: string | null;
}

function buildPaginationQuery(opts: PageOpts | undefined): string {
  if (!opts) return '';
  const params: string[] = [];
  if (typeof opts.limit === 'number' && opts.limit > 0) {
    params.push(`limit=${Math.min(100, Math.max(1, Math.floor(opts.limit)))}`);
  }
  if (opts.cursor) {
    // Backend sends URL-safe base64; encodeURIComponent is belt-and-braces
    // against any cursor character that needs escaping.
    params.push(`cursor=${encodeURIComponent(opts.cursor)}`);
  }
  return params.length === 0 ? '' : `?${params.join('&')}`;
}

function extractItemsArray<T>(raw: any): T[] {
  if (!raw) return [];
  const r = raw as any;
  if (Array.isArray(r.data)) return r.data as T[];
  if (Array.isArray(r.data?.echoes)) return r.data.echoes as T[];
  if (Array.isArray(r.data?.received_echoes))
    return r.data.received_echoes as T[];
  if (Array.isArray(r.echoes)) return r.echoes as T[];
  if (Array.isArray(r.received_echoes)) return r.received_echoes as T[];
  return [];
}

function extractNextCursor(raw: any): string | null {
  if (!raw) return null;
  const r = raw as any;
  return (
    (r.next_cursor as string | null) ??
    (r.data?.next_cursor as string | null) ??
    null
  );
}

export class EchoApiService extends BaseApiService {
  /** Generic single-page fetch. Returns the page items + the next cursor. */
  private async fetchPage<T>(
    endpoint: string,
    opts: PageOpts | undefined,
    successMsg: string,
  ): Promise<ApiResponse<Page<T>>> {
    const qs = buildPaginationQuery(opts);
    const response = await this.makeRequest<any>(
      `${endpoint}${qs}`,
      'GET',
      null,
      true,
    );
    const items = extractItemsArray<T>(response);
    const nextCursor = extractNextCursor(response);
    const wrapped = { ...response, data: { items, nextCursor } };
    return ApiErrorHandler.handleApiResponse<Page<T>>(wrapped, successMsg);
  }

  /** Generic full-list fetch — loops through pages until `next_cursor` is
   *  null (or the safety cap fires). Preserves the legacy contract for
   *  screens that haven't migrated to infinite-scroll yet. */
  private async fetchAllPages<T>(
    endpoint: string,
    successMsg: string,
  ): Promise<ApiResponse<T[]>> {
    const items: T[] = [];
    let cursor: string | null = null;
    let lastResponse: any = null;

    for (let page = 0; page < MAX_PAGES_FULL_FETCH; page++) {
      const qs = buildPaginationQuery({
        limit: PAGE_SIZE_FULL_FETCH,
        cursor,
      });
      const response = await this.makeRequest<any>(
        `${endpoint}${qs}`,
        'GET',
        null,
        true,
      );
      lastResponse = response;
      items.push(...extractItemsArray<T>(response));
      cursor = extractNextCursor(response);
      if (!cursor) break;
    }

    if (cursor) {
      // Safety-cap hit. Surface as a warning but return what we have —
      // truncated lists are strictly better than 500s.
      console.warn(
        `[EchoApi] fetchAllPages hit MAX_PAGES_FULL_FETCH=${MAX_PAGES_FULL_FETCH} ` +
          `on ${endpoint}; returning ${items.length} items, more remain`,
      );
    }

    return ApiErrorHandler.handleApiResponse(
      { ...lastResponse, data: items },
      successMsg,
    );
  }

  // ========== ECHOES ==========

  /** Fetch ALL echoes for the current user (paginates internally). Preserves
   *  the legacy contract — callers get one flat array. Use `getEchoesPage`
   *  for infinite-scroll UIs. */
  async getEchoes(): Promise<ApiResponse<EchoResponse[]>> {
    return this.fetchAllPages<EchoResponse>('/api/echoes', 'Echoes retrieved');
  }

  /** Fetch one page of echoes. `opts.cursor` from a prior call's
   *  `data.nextCursor`; pass `undefined`/`null` for the first page. */
  async getEchoesPage(
    opts?: PageOpts,
  ): Promise<ApiResponse<Page<EchoResponse>>> {
    return this.fetchPage<EchoResponse>(
      '/api/echoes',
      opts,
      'Echoes page retrieved',
    );
  }

  async getEcho(id: string): Promise<ApiResponse<EchoResponse>> {
    const response = await this.makeRequest<EchoResponse>(
      `/api/echoes/${id}`,
      'GET',
      null,
      true,
    );
    return ApiErrorHandler.handleApiResponse(response, 'Echo retrieved');
  }

  /** Fetch ALL inbox echoes (received by the current user). Loops through
   *  pages internally. The legacy shape-normalisation (data.echoes /
   *  received_echoes) is preserved via `extractItemsArray` so older backend
   *  versions still resolve. */
  async getInboxEchoes(): Promise<ApiResponse<EchoResponse[]>> {
    try {
      return await this.fetchAllPages<EchoResponse>(
        '/api/echoes/inbox',
        'Inbox echoes retrieved',
      );
    } catch (err: any) {
      // makeRequest throws on 5xx and network errors. Mirror the legacy
      // error envelope so the screens that show "Network error loading
      // inbox" keep showing it instead of crashing the FlatList.
      console.error(
        '[EchoInbox] request failed:',
        err?.message,
        err?.status,
        err,
      );
      return {
        success: false,
        data: undefined,
        message: err?.message || 'Network error loading inbox',
        error: 'NetworkError',
      };
    }
  }

  /** Fetch one page of inbox echoes. For infinite-scroll callers. */
  async getInboxEchoesPage(
    opts?: PageOpts,
  ): Promise<ApiResponse<Page<EchoResponse>>> {
    return this.fetchPage<EchoResponse>(
      '/api/echoes/inbox',
      opts,
      'Inbox echoes page retrieved',
    );
  }

  async createEcho(
    data: CreateEchoRequest,
  ): Promise<ApiResponse<EchoResponse>> {
    // One UUID per logical createEcho call. The BaseApiService 429
    // retry-with-backoff loop replays with the same headers, so a
    // 429-driven retry hits the server's idempotency cache on
    // subsequent attempts within the same flow. A fresh call from
    // the screen (e.g. the user tapping Save again after a manual
    // failure) generates a new UUID — that's a new logical attempt
    // and should not be deduped.
    const response = await this.makeRequest<EchoResponse>(
      '/api/echoes',
      'POST',
      data,
      true,
      { 'Idempotency-Key': uuidV4() },
    );
    return ApiErrorHandler.handleApiResponse(
      response,
      'Echo created successfully',
    );
  }

  async updateEcho(
    id: string,
    /**
     * `release_date` and `recipient_id` accept `null` to *clear* the stored
     * value (backend honours this via `model_dump(exclude_unset=True)`).
     * Omit the field from `data` if you don't want to change it.
     */
    data: Partial<
      Omit<
        CreateEchoRequest,
        'release_date' | 'recipient_id' | 'letter_to_recipient'
      >
    > & {
      media_url?: string;
      release_date?: string | null;
      recipient_id?: string | null;
      letter_to_recipient?: string | null;
    },
  ): Promise<ApiResponse<EchoResponse>> {
    const response = await this.makeRequest<EchoResponse>(
      `/api/echoes/${id}`,
      'PATCH',
      data,
      true,
    );
    return ApiErrorHandler.handleApiResponse(
      response,
      'Echo updated successfully',
    );
  }

  // ── Send-later helpers ─────────────────────────────────────────────────────
  // Thin semantic wrappers around updateEcho / release so call sites in the
  // detail-screen overflow menu read like English. All four ultimately hit
  // PATCH /api/echoes/{id} (or its /release variant).

  /** Attach (or replace) the recipient on a DRAFT echo. */
  async assignRecipient(
    echoId: string,
    recipientId: string,
  ): Promise<ApiResponse<EchoResponse>> {
    return this.updateEcho(echoId, { recipient_id: recipientId });
  }

  /** Set (or replace) the scheduled release date on a DRAFT echo. */
  async scheduleEcho(
    echoId: string,
    releaseDate: string,
  ): Promise<ApiResponse<EchoResponse>> {
    return this.updateEcho(echoId, { release_date: releaseDate });
  }

  /**
   * Clear the scheduled release date on a DRAFT echo.
   *
   * Use this for "Cancel scheduled send" — keeps the recipient attached but
   * unsets the date, so the row falls back to the "Saved" state.
   */
  async clearSchedule(echoId: string): Promise<ApiResponse<EchoResponse>> {
    return this.updateEcho(echoId, { release_date: null });
  }

  /**
   * Release a DRAFT echo to its recipient immediately (no-guardian path).
   *
   * Backend preconditions (enforced server-side): echo must be DRAFT, owned
   * by caller, have a `recipient_id`, and have no `guardian_id`. The server
   * transitions the echo to RELEASED and emails the recipient.
   *
   * Idempotency key: same contract as createEcho. The recipient
   * notification email is a user-visible side effect, so a 429-retry
   * within the same logical attempt must NOT trigger a duplicate email.
   * A fresh tap from the UI generates a new UUID — that's a new
   * logical attempt.
   */
  async releaseEcho(echoId: string): Promise<ApiResponse<EchoResponse>> {
    const response = await this.makeRequest<EchoResponse>(
      `/api/echoes/${echoId}/release`,
      'PATCH',
      null,
      true,
      { 'Idempotency-Key': uuidV4() },
    );
    return ApiErrorHandler.handleApiResponse(
      response,
      'Echo released successfully',
    );
  }

  /**
   * Release every echo in a multi-recipient send.
   *
   * The create flow uploads attachments to the FIRST row only, so releasing
   * that one alone would leave the other recipients with attachment-less
   * drafts that never arrive. The server copies the attachment metadata
   * across the group (shared S3 objects, no re-upload) and releases each
   * sibling, so every recipient gets their own email, push and read state.
   *
   * Same idempotency contract as releaseEcho — the notification emails are a
   * user-visible side effect a 429 retry must not duplicate.
   */
  async releaseEchoGroup(
    groupId: string,
  ): Promise<
    ApiResponse<{
      group_id: string;
      released: string[];
      released_count: number;
    }>
  > {
    const response = await this.makeRequest<{
      group_id: string;
      released: string[];
      released_count: number;
    }>(`/api/echoes/group/${groupId}/release`, 'PATCH', null, true, {
      'Idempotency-Key': uuidV4(),
    });
    return ApiErrorHandler.handleApiResponse(
      response,
      'Echo released successfully',
    );
  }

  async deleteEcho(id: string): Promise<ApiResponse<void>> {
    const response = await this.makeRequest<void>(
      `/api/echoes/${id}`,
      'DELETE',
      null,
      true,
    );
    return ApiErrorHandler.handleApiResponse(response, 'Echo deleted');
  }

  /**
   * Get a presigned S3 upload URL.
   *
   * @param fileType   MIME type e.g. 'audio/m4a', 'video/mp4', 'image/jpeg'
   * @param echoId     Required for echo media (audio/video/text attachments).
   *                   Omit for non-echo uploads (e.g. profile images) — backend
   *                   generates the URL without an echo association.
   * @param uploadType Hint to the backend: 'echo' (default) | 'profile'.
   *                   Allows the backend to apply appropriate S3 path/policy.
   *
   * All callers share the same endpoint and the same uploadMedia() utility,
   * so no separate API is needed for profile images.
   */
  async getUploadUrl(
    fileType: string,
    echoId?: string,
    uploadType: 'echo' | 'profile' = 'echo',
  ): Promise<ApiResponse<UploadUrlResponse>> {
    const response = await this.makeRequest<UploadUrlResponse>(
      '/api/echoes/upload-url',
      'POST',
      {
        file_type: fileType,
        upload_type: uploadType,
        ...(echoId ? { echo_id: echoId } : {}),
      },
      true,
    );
    return ApiErrorHandler.handleApiResponse(response, 'Upload URL retrieved');
  }

  async uploadMedia(
    uploadUrl: string,
    fileUri: string,
    contentType: string,
    onProgress?: (sent: number, total: number) => void,
  ): Promise<void> {
    // Stream the file natively to S3 via react-native-blob-util.
    // The previous implementation used `fetch(fileUri).blob()` which copies
    // the entire file across the JS bridge as a base64 string, then ships
    // it back across the bridge a second time as the request body —
    // catastrophic for video (a 1m14s clip could take 5+ minutes and
    // routinely OOM'd the JS thread). `ReactNativeBlobUtil.wrap(path)`
    // tells the native module to stream the file directly from disk into
    // the HTTP request, bypassing the bridge entirely.
    const localPath = stripFileScheme(fileUri);

    try {
      const task = ReactNativeBlobUtil.fetch(
        'PUT',
        uploadUrl,
        { 'Content-Type': contentType },
        ReactNativeBlobUtil.wrap(localPath),
      );

      if (onProgress) {
        // react-native-blob-util's TypeScript types declare the callback
        // params as `number`, but the native bridge actually delivers
        // strings on both iOS and Android. The library's .d.ts is wrong.
        // Type the inner callback honestly and coerce at the boundary —
        // anyone reading this in five years won't have to re-discover
        // the lib's bug.
        task.uploadProgress(
          { interval: 250 },
          (sent: string | number, total: string | number) => {
            onProgress(Number(sent), Number(total));
          },
        );
      }

      const response = await task;
      const status = response.respInfo?.status ?? 0;

      if (status < 200 || status >= 300) {
        const body = response.text?.() ?? '';
        console.error('S3 upload failed:', status, body);
        throw new Error(`Media upload failed (${status})`);
      }
    } catch (error: unknown) {
      // ReactNativeBlobUtil throws on network failure / cancellation;
      // surface a consistent message to the caller.
      if (
        error instanceof Error &&
        error.message.startsWith('Media upload failed')
      ) {
        throw error;
      }
      const message =
        error instanceof Error ? error.message : 'Unknown upload error';
      console.error('Native upload error:', message);
      throw new Error(`Cannot upload media file: ${message}`);
    }
  }

  /**
   * Tell the backend "the PUT succeeded — verify and commit it."
   *
   * The backend HEADs the S3 object, validates the key prefix matches the
   * caller's namespace, captures the real Content-Type + size + ETag from
   * S3 (not from caller input), and atomically writes the canonical
   * media_url to the echo row. This replaces the older client-driven
   * `PATCH /echoes/:id` with a `media_url` payload — that path is still
   * accepted by the backend for compatibility but is no longer the
   * recommended call shape.
   */
  async finalizeMedia(
    echoId: string,
    key: string,
    contentType?: string,
  ): Promise<ApiResponse<EchoResponse>> {
    // Same idempotency contract as createEcho — survives the 429 retry
    // loop within one logical attempt. Particularly important here
    // because the finalize call comes AFTER the S3 PUT succeeded: a
    // duplicate finalize without dedup would race the first one and
    // can produce a "media already finalized" reject on the second.
    //
    // Per-route timeout: see FINALIZE_MEDIA_TIMEOUT_MS rationale near
    // the top of the file.
    const response = await this.makeRequest<EchoResponse>(
      `/api/echoes/${encodeURIComponent(echoId)}/finalize-media`,
      'POST',
      {
        key,
        ...(contentType ? { content_type: contentType } : {}),
      },
      true,
      { 'Idempotency-Key': uuidV4() },
      { timeoutMs: FINALIZE_MEDIA_TIMEOUT_MS },
    );
    return ApiErrorHandler.handleApiResponse(response, 'Media finalized');
  }

  /**
   * Attach a client-extracted poster frame to a video echo.
   *
   * The poster is a JPEG produced by
   * ``react-native-compressor.createVideoThumbnail`` from the same
   * video the client just uploaded. After uploading the JPEG via the
   * standard single-PUT path, the client calls this to commit it as
   * the thumbnail on the echo row.
   *
   * No idempotency key — the poster slot is naturally idempotent (a
   * retry just overwrites the same URL). Default timeout is fine.
   */
  async attachPoster(
    echoId: string,
    key: string,
  ): Promise<ApiResponse<{ echo_id: string; poster_url: string }>> {
    const response = await this.makeRequest<{
      echo_id: string;
      poster_url: string;
    }>(
      `/api/echoes/${encodeURIComponent(echoId)}/attach-poster`,
      'POST',
      { key },
      true,
    );
    return ApiErrorHandler.handleApiResponse(response, 'Poster attached');
  }

  /**
   * Append a verified attachment to an echo (multi-attachment model).
   *
   * Unlike finalizeMedia (single media_url, first-write), this APPENDS — an
   * echo can carry a text message plus multiple photo/video/voice/file
   * attachments. Returns the echo with its current attachment list (signed).
   */
  async addAttachment(
    echoId: string,
    key: string,
    opts?: {
      contentType?: string;
      duration?: string;
      thumbKey?: string;
      filename?: string;
    },
  ): Promise<ApiResponse<EchoResponse>> {
    const response = await this.makeRequest<EchoResponse>(
      `/api/echoes/${encodeURIComponent(echoId)}/attachments`,
      'POST',
      {
        key,
        ...(opts?.contentType ? { content_type: opts.contentType } : {}),
        ...(opts?.duration ? { duration: opts.duration } : {}),
        ...(opts?.thumbKey ? { thumb_key: opts.thumbKey } : {}),
        ...(opts?.filename ? { filename: opts.filename } : {}),
      },
      true,
      { 'Idempotency-Key': uuidV4() },
    );
    return ApiErrorHandler.handleApiResponse(response, 'Attachment added');
  }

  /**
   * Remove an attachment from a DRAFT echo (edit flow). Owner-only, and the
   * backend rejects it once the echo is RELEASED. Returns the updated echo.
   */
  async removeAttachment(
    echoId: string,
    attachmentId: string,
  ): Promise<ApiResponse<EchoResponse>> {
    const response = await this.makeRequest<EchoResponse>(
      `/api/echoes/${encodeURIComponent(
        echoId,
      )}/attachments/${encodeURIComponent(attachmentId)}`,
      'DELETE',
      undefined,
      true,
    );
    return ApiErrorHandler.handleApiResponse(response, 'Attachment removed');
  }

  /**
   * Upload a single attachment and append it to the echo.
   *
   * Mirrors the media pipeline (compress → presigned PUT → S3) but finalizes
   * via addAttachment so multiple attachments can coexist. For video, extracts
   * and uploads a poster JPEG and passes its key as `thumbKey` so the
   * attachment carries a thumbnail.
   *
   * Single-PUT only today; very large videos (> MULTIPART_THRESHOLD) should go
   * through the dedicated video flow until attachment-multipart lands.
   */
  async uploadEchoAttachment(
    echoId: string,
    fileUri: string,
    contentType: string,
    opts?: { duration?: string; filename?: string },
    onStage?: (stage: UploadStage) => void,
  ): Promise<ApiResponse<EchoResponse>> {
    let workingUri = fileUri;
    try {
      if (contentType.startsWith('video/')) {
        const { uri } = await compressVideoIfNeeded(fileUri, fraction => {
          onStage?.({ type: 'compressing', fraction });
        });
        workingUri = uri;
      } else if (contentType.startsWith('image/')) {
        onStage?.({ type: 'compressing', fraction: 0 });
        const { uri } = await compressImageIfNeeded(fileUri);
        workingUri = uri;
        onStage?.({ type: 'compressing', fraction: 1 });
      }

      onStage?.({ type: 'requesting_url' });
      const presigned = await this.getUploadUrl(contentType, echoId, 'echo');
      if (!presigned.success || !presigned.data) {
        return forwardFailure<EchoResponse>(presigned);
      }
      const { upload_url, key } = presigned.data;

      await this.uploadMedia(
        upload_url,
        workingUri,
        contentType,
        (sent, total) => {
          onStage?.({ type: 'uploading', sent, total });
        },
      );

      // Video: best-effort poster so the attachment carries a thumbnail.
      let thumbKey: string | undefined;
      if (contentType.startsWith('video/')) {
        const posterKey = await this._uploadAttachmentPoster(
          echoId,
          workingUri,
        );
        thumbKey = posterKey ?? undefined;
      }

      onStage?.({ type: 'finalizing' });
      const added = await this.addAttachment(echoId, key, {
        contentType,
        duration: opts?.duration,
        thumbKey,
        filename: opts?.filename,
      });
      if (!added.success) {
        return {
          ...added,
          error:
            added.error ||
            'Upload completed but could not be confirmed. Please try again.',
        };
      }
      return added;
    } finally {
      if (workingUri !== fileUri) {
        await unlinkQuietly(workingUri);
      }
    }
  }

  /** Extract + upload a poster for a video attachment; returns the S3 key. */
  private async _uploadAttachmentPoster(
    echoId: string,
    videoUri: string,
  ): Promise<string | null> {
    let posterPath: string | null = null;
    try {
      posterPath = await createPosterThumbnail(videoUri);
      if (!posterPath) return null;
      const presigned = await this.getUploadUrl('image/jpeg', echoId, 'echo');
      if (!presigned.success || !presigned.data) return null;
      const { upload_url, key } = presigned.data;
      await this.uploadMedia(upload_url, posterPath, 'image/jpeg');
      return key;
    } catch (err) {
      console.warn('Attachment poster failed:', err);
      return null;
    } finally {
      if (posterPath) {
        await unlinkQuietly(posterPath);
      }
    }
  }

  // ========== Multipart upload (files > MULTIPART_THRESHOLD) ==========
  //
  // Wraps the four backend routes that bridge to S3's MultipartUpload
  // API. Used by uploadEchoMedia when the source file is large enough
  // that the single-PUT path becomes lossy on cellular. The actual
  // orchestration (slice → upload parts → complete) lives in
  // services/api/multipart.ts; these are just typed wrappers around
  // makeRequest.

  async initiateMultipart(
    echoId: string,
    fileType: string,
  ): Promise<ApiResponse<MultipartInitiateResponse>> {
    const response = await this.makeRequest<MultipartInitiateResponse>(
      `/api/echoes/${encodeURIComponent(echoId)}/multipart/initiate`,
      'POST',
      { file_type: fileType },
      true,
      { 'Idempotency-Key': uuidV4() },
    );
    return ApiErrorHandler.handleApiResponse(
      response,
      'Multipart upload initiated',
    );
  }

  async getMultipartPartUrls(
    echoId: string,
    uploadId: string,
    key: string,
    partNumbers: number[],
  ): Promise<ApiResponse<MultipartPartUrlsResponse>> {
    // NOT idempotency-keyed — the server doesn't cache these either,
    // because the presigned URLs themselves rotate every call.
    const response = await this.makeRequest<MultipartPartUrlsResponse>(
      `/api/echoes/${encodeURIComponent(echoId)}/multipart/part-urls`,
      'POST',
      { upload_id: uploadId, key, part_numbers: partNumbers },
      true,
    );
    return ApiErrorHandler.handleApiResponse(response, 'Part URLs generated');
  }

  async completeMultipart(
    echoId: string,
    uploadId: string,
    key: string,
    parts: Array<{ part_number: number; etag: string }>,
  ): Promise<ApiResponse<EchoResponse>> {
    // Per-route timeout: see COMPLETE_MULTIPART_TIMEOUT_MS rationale near
    // the top of the file. The timeout gates the BACKEND complete call,
    // not the per-part S3 PUTs (those run on react-native-blob-util's
    // native transport with its own ~60 s default).
    //
    // Idempotency key is DERIVED from upload_id (not a fresh UUID per
    // call): two complete attempts for the same S3 upload session must
    // hit the same server-side cache entry. A fresh UUID per call
    // would defeat the dedup if the app retried after a crash mid-
    // flight or the user re-tapped Save before the first attempt's
    // response landed.
    const idempotencyKey = `mp-complete:${uploadId}`;
    const response = await this.makeRequest<EchoResponse>(
      `/api/echoes/${encodeURIComponent(echoId)}/multipart/complete`,
      'POST',
      { upload_id: uploadId, key, parts },
      true,
      { 'Idempotency-Key': idempotencyKey },
      { timeoutMs: COMPLETE_MULTIPART_TIMEOUT_MS },
    );
    return ApiErrorHandler.handleApiResponse(
      response,
      'Multipart upload completed',
    );
  }

  async abortMultipart(
    echoId: string,
    uploadId: string,
    key: string,
  ): Promise<ApiResponse<void>> {
    const response = await this.makeRequest<void>(
      `/api/echoes/${encodeURIComponent(echoId)}/multipart/abort`,
      'POST',
      { upload_id: uploadId, key },
      true,
    );
    return ApiErrorHandler.handleApiResponse(
      response,
      'Multipart upload aborted',
    );
  }

  /**
   * End-to-end echo-media upload: compress → presign → stream → finalize.
   *
   * Why this exists: three screens (NewEchoVideoScreen, NewEchoAudioScreen,
   * NewEchoComposeScreen) each duplicated the same six lines of glue code
   * around `getUploadUrl + uploadMedia + updateEcho`. Centralizing the
   * pipeline lets us:
   *   - apply compression uniformly (only on this path; profile-photo
   *     upload-paths in ProfileScreen / AddNewProfileScreen still call
   *     getUploadUrl + uploadMedia directly because they have a separate
   *     compression sequence already, via compressImageIfNeeded);
   *   - emit consistent UploadStage events so each screen's progress UI
   *     can use the same shape; and
   *   - migrate to the new POST /finalize-media endpoint in one place.
   *
   * @param echoId The echo this media belongs to. Must exist on the
   *   backend already (a stub row was created by `createEcho`).
   * @param fileUri Local URI of the file to upload. May be transformed
   *   by compression before the PUT.
   * @param contentType MIME type of the *original* file. Compression may
   *   change the underlying container (mp4 vs mov) but we pass the source
   *   MIME so the backend's HeadObject sees the right value.
   * @param onStage Optional progress reporter. Fires for compressing /
   *   requesting URL / uploading (bytes) / finalizing transitions.
   * @param onBackground Optional callback fired the FIRST time the user
   *   backgrounds the app while the upload is in flight. Use it to
   *   surface a "your save will pause when the app is backgrounded"
   *   hint. Today's upload pipeline does not survive full backgrounding
   *   (see uploadLifecycle.ts for the roadmap); the callback exists so
   *   screens can warn the user rather than silently failing.
   *
   * @returns The fully populated echo row (status, media_url, recipient,
   *   etc.) — same shape as `GET /echoes/{id}` so callers can drop it
   *   straight into their cached state.
   */
  async uploadEchoMedia(
    echoId: string,
    fileUri: string,
    contentType: string,
    onStage?: (stage: UploadStage) => void,
    onBackground?: () => void,
  ): Promise<ApiResponse<EchoResponse>> {
    // Wrap the entire pipeline (compress → upload → finalize) in an
    // AppState listener so the screen can surface a "save will pause"
    // hint if the user backgrounds mid-upload. The monitor also feeds
    // backgrounded_during_upload into the telemetry event below.
    return withUploadLifecycle({ onBackground }, async monitor => {
      // Pre-pipeline: measure source size so the telemetry event has
      // a denominator for "compression ratio" analyses. Failing to
      // stat (PHAsset URI, etc.) yields 0 — not meaningful but
      // doesn't break anything.
      const originalBytes = (await getFileSize(fileUri)) ?? 0;
      const accumulator = new UploadMetricsAccumulator(
        echoId,
        contentType,
        originalBytes,
        'single-put', // _uploadEchoMediaInner flips to 'multipart' if the
        // post-compression size crosses MULTIPART_THRESHOLD.
      );

      try {
        const result = await this._uploadEchoMediaInner(
          echoId,
          fileUri,
          contentType,
          onStage,
          accumulator,
        );
        // Fire-and-forget — never block on telemetry. void to keep
        // the promise floating; uploadTelemetry handles its own
        // errors internally.
        void fireUploadTelemetry(
          accumulator.build({
            status: result.success ? 'success' : 'failed',
            failureStage: result.success
              ? undefined
              : // The inner function only returns a failure envelope
                // for the finalize step today (other failures throw);
                // accumulator.lastEnteredStage gives a defensible
                // best-guess for the failed-envelope case.
                accumulator.lastEnteredStage ?? 'finalize',
            errorMessage: result.success ? undefined : result.error,
            backgroundedDuringUpload: monitor.isBackgroundedSinceStart,
            appStateAtCompletion:
              AppState.currentState === 'background' ? 'background' : 'active',
          }),
        );
        return result;
      } catch (err) {
        void fireUploadTelemetry(
          accumulator.build({
            status: 'failed',
            failureStage: accumulator.lastEnteredStage ?? 'upload',
            errorMessage: err instanceof Error ? err.message : String(err),
            backgroundedDuringUpload: monitor.isBackgroundedSinceStart,
            appStateAtCompletion:
              AppState.currentState === 'background' ? 'background' : 'active',
          }),
        );
        throw err;
      }
    });
  }

  private async _uploadEchoMediaInner(
    echoId: string,
    fileUri: string,
    contentType: string,
    onStage?: (stage: UploadStage) => void,
    accumulator?: UploadMetricsAccumulator,
  ): Promise<ApiResponse<EchoResponse>> {
    // workingUri tracks the file we're actually uploading. If
    // compression runs, it's a compressed copy in the cache dir; the
    // try/finally below guarantees it gets unlinked no matter how the
    // pipeline ends — including if compression itself throws partway
    // (the original bug: the try block started AFTER compression, so
    // a failed compress left a partial temp file behind).
    let workingUri = fileUri;
    try {
      // 1. Compress when the source is large.
      if (contentType.startsWith('video/')) {
        accumulator?.markStageStart('compress');
        const { uri } = await compressVideoIfNeeded(fileUri, fraction => {
          onStage?.({ type: 'compressing', fraction });
        });
        workingUri = uri;
        accumulator?.markStageEnd('compress');
      } else if (contentType.startsWith('image/')) {
        accumulator?.markStageStart('compress');
        onStage?.({ type: 'compressing', fraction: 0 });
        const { uri } = await compressImageIfNeeded(fileUri);
        workingUri = uri;
        onStage?.({ type: 'compressing', fraction: 1 });
        accumulator?.markStageEnd('compress');
      }

      // 2. Decide single-PUT vs multipart based on (post-compression)
      // file size. Anything we can't measure (PHAsset-style URI before
      // export) defaults to single-PUT.
      const fileSize = await getFileSize(workingUri);
      if (fileSize !== null) {
        accumulator?.setCompressedBytes(fileSize);
      }
      if (fileSize !== null && fileSize >= MULTIPART_THRESHOLD) {
        accumulator?.setUploadPath('multipart');
        accumulator?.markStageStart('upload');
        const result = await uploadMediaMultipart({
          api: this,
          echoId,
          fileUri: workingUri,
          contentType,
          fileSize,
          onStage,
        });
        accumulator?.markStageEnd('upload');
        // Fire-and-forget poster extraction for video. Failure is
        // non-fatal — the echo is already saved; the poster just
        // won't appear in lists until the user re-uploads. See
        // _attachPosterIfVideo for details.
        if (result.success && contentType.startsWith('video/')) {
          void this._attachPosterIfVideo(echoId, workingUri);
        }
        return result;
      }

      // 3. Single-PUT path. Ask the backend for a presigned PUT URL.
      accumulator?.markStageStart('presign');
      onStage?.({ type: 'requesting_url' });
      const presigned = await this.getUploadUrl(contentType, echoId, 'echo');
      if (!presigned.success || !presigned.data) {
        return forwardFailure<EchoResponse>(presigned);
      }
      const { upload_url, key } = presigned.data;
      accumulator?.markStageEnd('presign');

      // 4. Stream the (possibly compressed) file to S3.
      accumulator?.markStageStart('upload');
      await this.uploadMedia(
        upload_url,
        workingUri,
        contentType,
        (sent, total) => {
          onStage?.({ type: 'uploading', sent, total });
        },
      );
      accumulator?.markStageEnd('upload');

      // 5. Atomic commit. Server HEADs S3, captures truth, writes DDB.
      // If this fails, the bytes are in S3 but the echo row has no
      // media_url — the user must re-attempt media attach. We surface
      // a specific error message so the UI can tell them so.
      accumulator?.markStageStart('finalize');
      onStage?.({ type: 'finalizing' });
      const finalized = await this.finalizeMedia(echoId, key, contentType);
      accumulator?.markStageEnd('finalize');
      if (!finalized.success) {
        // Use || (not ??) — backend may return `error: ''` for a 500.
        // The user-facing copy is intentionally specific: the bytes ARE
        // in S3 at this point, so "upload failed" is misleading. The
        // remediation is "try saving again", which re-creates the row.
        return {
          ...finalized,
          error:
            finalized.error ||
            'Upload completed but could not be confirmed. Please try saving again.',
        };
      }
      // Fire-and-forget poster extraction for video echoes. Doesn't
      // block the user's save — if it fails, the echo is still saved
      // and the list just won't show a thumbnail for this video.
      if (contentType.startsWith('video/')) {
        void this._attachPosterIfVideo(echoId, workingUri);
      }
      return finalized;
    } finally {
      // Best-effort cleanup of the compressed temp file. The original
      // (picker-supplied) URI is the platform's — never touch it.
      if (workingUri !== fileUri) {
        await unlinkQuietly(workingUri);
      }
    }
  }

  /**
   * Extract a poster frame from a video and attach it to the echo.
   *
   * Runs as fire-and-forget AFTER a successful video upload. Failure
   * at any step is non-fatal — the echo is already saved; the worst
   * outcome is "no thumbnail in vault list for this video," which
   * the UI handles by falling back to the existing motif/avatar.
   *
   * Pipeline:
   *   1. createVideoThumbnail(workingUri) → JPEG at app cache path
   *   2. getUploadUrl(image/jpeg, echoId) → presigned URL + S3 key
   *   3. uploadMedia(uploadUrl, posterPath) → bytes land in S3
   *   4. attachPoster(echoId, key) → backend writes poster_url to DDB
   *   5. cleanup the local poster file
   *
   * No retry on failure (don't compound a low-impact secondary task).
   * No idempotency key (the backend route allows overwrite, so a
   * retried call is harmless).
   */
  private async _attachPosterIfVideo(
    echoId: string,
    videoUri: string,
  ): Promise<void> {
    let posterPath: string | null = null;
    try {
      posterPath = await createPosterThumbnail(videoUri);
      if (!posterPath) return; // generation failed; logged inside helper

      const presigned = await this.getUploadUrl('image/jpeg', echoId, 'echo');
      if (!presigned.success || !presigned.data) {
        console.warn('Poster upload-url failed:', presigned.error ?? 'unknown');
        return;
      }
      const { upload_url, key } = presigned.data;

      await this.uploadMedia(upload_url, posterPath, 'image/jpeg');
      const attached = await this.attachPoster(echoId, key);
      if (!attached.success) {
        console.warn('attachPoster failed:', attached.error ?? 'unknown');
      }
    } catch (err) {
      // Never propagate — caller is `void`-ing this.
      console.warn('Poster attach pipeline failed:', err);
    } finally {
      if (posterPath) {
        await unlinkQuietly(posterPath);
      }
    }
  }

  // ========== GUARDIANS ==========

  async getGuardians(): Promise<ApiResponse<Guardian[]>> {
    return this.fetchAllPages<Guardian>(
      '/api/guardians',
      'Guardians retrieved',
    );
  }

  async getGuardiansPage(
    opts?: PageOpts,
  ): Promise<ApiResponse<Page<Guardian>>> {
    return this.fetchPage<Guardian>(
      '/api/guardians',
      opts,
      'Guardians page retrieved',
    );
  }

  /**
   * Add a guardian. Sends an invitation email — same idempotency rationale
   * as createEcho / releaseEcho: a 429-driven retry within one logical
   * attempt must not produce duplicate emails. Fresh UUID per call.
   */
  async addGuardian(
    data: CreateGuardianRequest,
  ): Promise<ApiResponse<Guardian>> {
    const response = await this.makeRequest<Guardian>(
      '/api/guardians',
      'POST',
      data,
      true,
      { 'Idempotency-Key': uuidV4() },
    );
    return ApiErrorHandler.handleApiResponse(response, 'Guardian added');
  }

  async removeGuardian(id: string): Promise<ApiResponse<void>> {
    const response = await this.makeRequest<void>(
      `/api/guardians/${id}`,
      'DELETE',
      null,
      true,
    );
    return ApiErrorHandler.handleApiResponse(response, 'Guardian removed');
  }

  // ========== RECIPIENTS ==========

  async getRecipients(): Promise<ApiResponse<Recipient[]>> {
    return this.fetchAllPages<Recipient>(
      '/api/recipients',
      'Recipients retrieved',
    );
  }

  async getRecipientsPage(
    opts?: PageOpts,
  ): Promise<ApiResponse<Page<Recipient>>> {
    return this.fetchPage<Recipient>(
      '/api/recipients',
      opts,
      'Recipients page retrieved',
    );
  }

  /**
   * Add a recipient. Sends an invitation email — same idempotency rationale
   * as createEcho / addGuardian. Fresh UUID per call.
   */
  async addRecipient(
    data: CreateRecipientRequest,
  ): Promise<ApiResponse<Recipient>> {
    const response = await this.makeRequest<Recipient>(
      '/api/recipients',
      'POST',
      data,
      true,
      { 'Idempotency-Key': uuidV4() },
    );
    return ApiErrorHandler.handleApiResponse(response, 'Recipient added');
  }

  async removeRecipient(id: string): Promise<ApiResponse<void>> {
    const response = await this.makeRequest<void>(
      `/api/recipients/${id}`,
      'DELETE',
      null,
      true,
    );
    return ApiErrorHandler.handleApiResponse(response, 'Recipient removed');
  }

  /**
   * Update a recipient. Send only the fields that changed — any subset of
   * name / email / profile_image_url (the canonical S3 URL from the
   * getUploadUrl + uploadMedia flow). Undefined fields are dropped.
   *
   * An email change re-routes every undelivered echo to the new address. If
   * the recipient already has delivered echoes the server may return a NEW
   * `recipient_id`; callers must use the id in the response and reload the
   * recipient list rather than patching local state by the old id.
   */
  async updateRecipient(
    id: string,
    changes: RecipientUpdate,
  ): Promise<ApiResponse<Recipient>> {
    const body = Object.fromEntries(
      Object.entries(changes).filter(([, v]) => v !== undefined && v !== null),
    );
    if (Object.keys(body).length === 0) {
      return {
        success: false,
        message: 'Nothing to update',
        error: 'ValidationError',
      };
    }
    const response = await this.makeRequest<Recipient>(
      `/api/recipients/${id}`,
      'PATCH',
      body,
      true,
    );
    return ApiErrorHandler.handleApiResponse(response, 'Recipient updated');
  }

  /** Picture-only update. Kept for callers that change just the photo. */
  async updateRecipientPhoto(
    id: string,
    profileImageUrl: string,
  ): Promise<ApiResponse<Recipient>> {
    return this.updateRecipient(id, { profile_image_url: profileImageUrl });
  }
}

export const echoApiService = new EchoApiService();
