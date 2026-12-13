/**
 * Casting a vote (POST /api/pledge/cycles/{id}/votes, contract pledge-1.0).
 *
 * A `VoteAttempt` owns its Idempotency-Key: TRY AGAIN re-sends the same
 * attempt, so a retry after a lost response cannot count twice (the server
 * also replays a same-cause vote as 200). Outcomes:
 *   success   201, 200 replay, 409 already_voted (the stored vote stands)
 *   rejected  409 voting_closed|voting_not_open, 403 not_eligible,
 *             404 cycle_not_found, 422 invalid_cause → a specific message
 *   disabled  403 feature_disabled → Coming Soon
 *   failed    network / unknown / bad body → the "didn't go through" screen
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import uuid from 'react-native-uuid';

import { PledgeApiError, type PledgeClient } from './client';
import { getPledgeClient } from './clientRegistry';
import { VOTE_COPY } from './copy';
import type { PledgeErrorCode, PledgeState } from './types';

export interface VoteAttempt {
  cycleId: string;
  causeId: string;
  idempotencyKey: string;
}

export type VoteRejectionCode = keyof typeof VOTE_COPY.rejected;

export type VoteOutcome =
  | {
      kind: 'success';
      created: boolean;
      /** The vote the server holds; null if it did not say. */
      storedCauseId: string | null;
      /** The stored vote is not the cause the user just chose. */
      differs: boolean;
    }
  | { kind: 'rejected'; code: VoteRejectionCode; message: string }
  | { kind: 'disabled' }
  | { kind: 'failed'; code: PledgeErrorCode };

/** Logs a failure in the vote follow-up (navigation etc.) in dev builds. */
export function reportVoteFlowError(err: unknown): void {
  if (__DEV__) console.warn('[pledge] vote follow-up failed', err);
}

export function newVoteAttempt(cycleId: string, causeId: string): VoteAttempt {
  return { cycleId, causeId, idempotencyKey: String(uuid.v4()) };
}

function isRejection(code: PledgeErrorCode): code is VoteRejectionCode {
  return code in VOTE_COPY.rejected;
}

function outcomeOfError(err: unknown, attempt: VoteAttempt): VoteOutcome {
  if (!(err instanceof PledgeApiError)) {
    return { kind: 'failed', code: 'unknown' };
  }
  if (err.code === 'already_voted') {
    const stored = err.myVote?.cause_id ?? null;
    return {
      kind: 'success',
      created: false,
      storedCauseId: stored,
      differs: stored !== null && stored !== attempt.causeId,
    };
  }
  if (err.code === 'feature_disabled') return { kind: 'disabled' };
  if (isRejection(err.code)) {
    return {
      kind: 'rejected',
      code: err.code,
      message: VOTE_COPY.rejected[err.code],
    };
  }
  return { kind: 'failed', code: err.code };
}

export async function submitPledgeVote(
  client: PledgeClient,
  attempt: VoteAttempt,
): Promise<VoteOutcome> {
  try {
    const res = await client.castVote(
      attempt.cycleId,
      attempt.causeId,
      attempt.idempotencyKey,
    );
    return {
      kind: 'success',
      created: res.created,
      storedCauseId: res.vote.cause_id,
      differs: res.vote.cause_id !== attempt.causeId,
    };
  } catch (err) {
    return outcomeOfError(err, attempt);
  }
}

/** Route params for the Vote confirmation screen. */
export interface VoteConfirmationParams {
  /** Name of the stored cause when it differs from the user's choice. */
  alreadyVotedFor: string | null;
}

function causeName(state: PledgeState | null, causeId: string): string | null {
  return (
    state?.cycle?.candidates.find(c => c.cause_id === causeId)?.name ?? null
  );
}

/**
 * After a successful vote: re-reads GET /state (so the stored vote is the
 * server's) and builds the confirmation params. Falls back to `known` when
 * the refresh fails; the vote itself already succeeded.
 */
export async function confirmationParamsAfterVote(
  client: PledgeClient,
  outcome: Extract<VoteOutcome, { kind: 'success' }>,
  known: PledgeState | null,
): Promise<VoteConfirmationParams> {
  let state = known;
  try {
    state = await client.getState();
  } catch {
    // Keep `known`: Home and Ledger refetch on focus anyway.
  }
  const stored = outcome.storedCauseId;
  return {
    alreadyVotedFor:
      outcome.differs && stored ? causeName(state, stored) : null,
  };
}

/**
 * Submits one attempt at a time: presses while a POST (or its follow-up)
 * is in flight are ignored, so a vote is never sent twice concurrently.
 */
export function useVoteSubmit(): {
  submitting: boolean;
  submit: (
    attempt: VoteAttempt,
    handle: (outcome: VoteOutcome) => Promise<void> | void,
  ) => Promise<void>;
} {
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = useCallback(
    async (
      attempt: VoteAttempt,
      handle: (outcome: VoteOutcome) => Promise<void> | void,
    ) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setSubmitting(true);
      try {
        // The handler runs inside the in-flight window, so a press during
        // the follow-up (refresh, navigation) is ignored too. If the screen
        // left meanwhile, nothing navigates: Home / Ledger refetch on focus.
        const outcome = await submitPledgeVote(getPledgeClient(), attempt);
        if (mounted.current) await handle(outcome);
      } finally {
        inFlight.current = false;
        if (mounted.current) setSubmitting(false);
      }
    },
    [],
  );

  return { submitting, submit };
}
