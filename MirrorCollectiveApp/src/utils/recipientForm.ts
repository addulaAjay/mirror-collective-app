/**
 * Validation + diffing for the Echo Vault recipient form (add / edit).
 *
 * Mirrors the backend contract for POST / PATCH /api/recipients:
 *   name  — trimmed, 1..100 chars
 *   email — valid address, trimmed (the server lower-cases it)
 */
import type { ApiResponse } from '@types';

export const RECIPIENT_NAME_MAX_LENGTH = 100;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email);
}

/** Returns a user-facing message for the first problem, or null when valid. */
export function validateRecipientFields(
  name: string,
  email: string,
): string | null {
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  if (!trimmedName) return 'Please enter a name.';
  if (trimmedName.length > RECIPIENT_NAME_MAX_LENGTH) {
    return `Name must be ${RECIPIENT_NAME_MAX_LENGTH} characters or fewer.`;
  }
  if (!trimmedEmail) return 'Please enter an email address.';
  if (!isValidEmail(trimmedEmail)) return 'Please enter a valid email address.';
  return null;
}

/** Body for PATCH /api/recipients/{id}. Every field optional; send only changes. */
export interface RecipientUpdate {
  name?: string;
  email?: string;
  profile_image_url?: string;
}

interface RecipientIdentity {
  name: string;
  email: string;
}

interface RecipientEdits extends RecipientIdentity {
  /** Canonical S3 URL of a newly uploaded photo, if one was picked. */
  profileImageUrl?: string;
}

const sameEmail = (a: string, b: string): boolean =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/** True when the name or email differs from the saved recipient. */
export function hasIdentityChanges(
  original: RecipientIdentity,
  edits: RecipientIdentity,
): boolean {
  return (
    edits.name.trim() !== original.name.trim() ||
    !sameEmail(edits.email, original.email)
  );
}

/** True when the email differs (case-insensitively) from the saved one. */
export function isEmailChanged(original: string, edited: string): boolean {
  return !sameEmail(original, edited);
}

/** Builds the PATCH body with only the fields that actually changed. */
export function buildRecipientUpdate(
  original: RecipientIdentity,
  edits: RecipientEdits,
): RecipientUpdate {
  const name = edits.name.trim();
  const email = edits.email.trim();
  return {
    ...(name !== original.name.trim() ? { name } : {}),
    ...(isEmailChanged(original.email, email) ? { email } : {}),
    ...(edits.profileImageUrl
      ? { profile_image_url: edits.profileImageUrl }
      : {}),
  };
}

/** Maps a failed save response to a clear, user-facing message. */
export function recipientSaveErrorMessage(
  response: ApiResponse<unknown>,
): string {
  if (response.statusCode === 409) {
    return 'You already have a recipient with this email.';
  }
  if (response.statusCode === 404) {
    return 'This recipient no longer exists. Go back and refresh the list.';
  }
  // For 422 the error handler puts the field-level message in `message`.
  return response.message || response.error || 'Failed to update recipient';
}
