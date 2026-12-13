import { spacing } from '@theme';

import {
  LOGO_HEADER_PAD,
  RR_FAIL_TOP_GAP,
  RR_HEADER_GAP,
  RR_LOADING_TOP_GAP,
  RR_STATE_TOP_GAP,
} from '../layout';

describe('Reflection Room layout constants', () => {
  it('RR_HEADER_GAP is Figma 40 minus the LogoHeader pad', () => {
    expect(
      Math.abs(RR_HEADER_GAP - (spacing.xxxl - LOGO_HEADER_PAD)),
    ).toBeLessThanOrEqual(0.5);
  });

  // Figma 7128:6806 / 7128:2795 / 7128:8894 / 7128:9225 / 7128:7137: the
  // rowless state message starts 180 below the header frame.
  it('RR_STATE_TOP_GAP is Figma 180 minus the LogoHeader pad', () => {
    expect(
      Math.abs(RR_STATE_TOP_GAP - (180 - LOGO_HEADER_PAD)),
    ).toBeLessThanOrEqual(0.5);
  });

  // Figma 7128:7468: the Signature loading heading sits 85 below the header.
  it('RR_LOADING_TOP_GAP is Figma 85 minus the LogoHeader pad', () => {
    expect(
      Math.abs(RR_LOADING_TOP_GAP - (85 - LOGO_HEADER_PAD)),
    ).toBeLessThanOrEqual(0.5);
  });

  // Figma 7128:10048: the landing fail heading sits 110 below the header.
  it('RR_FAIL_TOP_GAP is Figma 110 minus the LogoHeader pad', () => {
    expect(
      Math.abs(RR_FAIL_TOP_GAP - (110 - LOGO_HEADER_PAD)),
    ).toBeLessThanOrEqual(0.5);
  });

  // A fractional top pad collapsed an auto-fit title on iOS.
  it.each([
    ['RR_HEADER_GAP', RR_HEADER_GAP],
    ['RR_STATE_TOP_GAP', RR_STATE_TOP_GAP],
    ['RR_LOADING_TOP_GAP', RR_LOADING_TOP_GAP],
    ['RR_FAIL_TOP_GAP', RR_FAIL_TOP_GAP],
  ])('%s is a whole number of points', (_name, value) => {
    expect(Number.isInteger(value)).toBe(true);
  });
});
