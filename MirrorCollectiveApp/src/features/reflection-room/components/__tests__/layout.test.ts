import { spacing } from '@theme';

import { LOGO_HEADER_PAD, RR_HEADER_GAP } from '../layout';

describe('Reflection Room layout constants', () => {
  it('RR_HEADER_GAP is Figma 40 minus the LogoHeader pad', () => {
    expect(
      Math.abs(RR_HEADER_GAP - (spacing.xxxl - LOGO_HEADER_PAD)),
    ).toBeLessThanOrEqual(0.5);
  });

  // A fractional top pad collapsed an auto-fit title on iOS.
  it('RR_HEADER_GAP is a whole number of points', () => {
    expect(Number.isInteger(RR_HEADER_GAP)).toBe(true);
  });
});
