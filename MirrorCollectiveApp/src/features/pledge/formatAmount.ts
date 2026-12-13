/**
 * Ledger amounts (contract pledge-1.0 display rules): $600 / $1.2K / $12K.
 * Values are floored, never rounded up, because they are public claims about
 * money given. No "$0K": anything under $1,000 is shown in whole dollars.
 */

import type { DonationStatus } from './types';

const THOUSAND = 1_000;
const MILLION = 1_000_000;

/** Floors to one decimal and drops a trailing ".0". */
function oneDecimal(value: number): string {
  const tenths = Math.floor(value * 10);
  return tenths % 10 === 0 ? String(tenths / 10) : (tenths / 10).toFixed(1);
}

/** Whole cents → "$600" / "$1.2K" / "$12K" / "$1.2M"; null if invalid. */
export function formatUsdCompact(cents: number): string | null {
  if (!Number.isInteger(cents) || cents < 0) return null;
  const dollars = Math.floor(cents / 100);
  if (dollars < THOUSAND) return `$${dollars}`;
  if (dollars < MILLION) return `$${oneDecimal(dollars / THOUSAND)}K`;
  return `$${oneDecimal(dollars / MILLION)}M`;
}

/** A donation's amount, or null when it must not be shown (pending/unset). */
export function formatPledgeAmount(
  donation: { amount_cents: number | null; status: DonationStatus } | null,
): string | null {
  if (!donation || donation.status !== 'completed') return null;
  if (donation.amount_cents === null) return null;
  return formatUsdCompact(donation.amount_cents);
}
