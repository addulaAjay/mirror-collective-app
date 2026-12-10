import { spacing, verticalScale } from '@theme';

/**
 * LogoHeader adds `paddingVertical: verticalScale(12)` around its 52pt logo
 * (src/components/LogoHeader.tsx). Figma's header frame (Frame 383) is the
 * bare 52pt row, so every "N below the header" in Figma is N − this pad in
 * the app. The shared header is used app-wide, so the screens compensate.
 */
export const LOGO_HEADER_PAD = verticalScale(12);

/**
 * Figma: 40 from the header frame to the first Reflection Room content.
 * Rounded: a fractional top pad made iOS `adjustsFontSizeToFit` shrink the
 * one-line PRACTICE COMPLETE title to a few points on device.
 */
export const RR_HEADER_GAP = Math.round(spacing.xxxl - LOGO_HEADER_PAD);
