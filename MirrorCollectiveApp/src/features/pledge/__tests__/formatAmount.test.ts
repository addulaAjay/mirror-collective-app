/**
 * Ledger amount display rules (contract pledge-1.0): $600 / $1.2K / $88K,
 * never "$0K", and never an amount for a pending donation.
 */
import { formatPledgeAmount, formatUsdCompact } from '../formatAmount';

describe('formatUsdCompact', () => {
  it.each([
    [0, '$0'],
    [100, '$1'],
    [60000, '$600'],
    [99999, '$999'],
    [100000, '$1K'],
    [120000, '$1.2K'],
    [125000, '$1.2K'], // floored: a public financial claim never rounds up
    [199999, '$1.9K'],
    [8800000, '$88K'],
    [8850000, '$88.5K'],
    [99999999, '$999.9K'],
    [100000000, '$1M'],
    [125000000, '$1.2M'],
  ])('%i cents -> %s', (cents, expected) => {
    expect(formatUsdCompact(cents)).toBe(expected);
  });

  it('never renders "$0K"', () => {
    for (const cents of [0, 1, 50, 99, 99999]) {
      expect(formatUsdCompact(cents)).not.toMatch(/\$0K/);
    }
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY, 1.5])(
    'returns null for an invalid amount (%p)',
    cents => {
      expect(formatUsdCompact(cents)).toBeNull();
    },
  );
});

describe('formatPledgeAmount', () => {
  it('shows a completed donation', () => {
    expect(
      formatPledgeAmount({ amount_cents: 8800000, status: 'completed' }),
    ).toBe('$88K');
  });

  it('shows no amount while the donation is pending, even if one is set', () => {
    expect(
      formatPledgeAmount({ amount_cents: 8800000, status: 'pending' }),
    ).toBeNull();
  });

  it('shows no amount when the amount is null', () => {
    expect(
      formatPledgeAmount({ amount_cents: null, status: 'completed' }),
    ).toBeNull();
  });

  it('shows nothing for a missing donation', () => {
    expect(formatPledgeAmount(null)).toBeNull();
  });
});
