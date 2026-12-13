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

/**
 * Figma: the rowless state layouts (no Back · title · info row) start their
 * heading 180 below the header frame — Echo Signature error 7128:6806 and
 * none-found 7128:7137, Echo Map error 7128:2795, Mirror Moment loading
 * 7128:9225 and error 7128:8894, Today's Motif error 7128:6408. The states
 * with no frame that share those components use it too (FIGMA_VS_HANDOFF #17).
 * Rounded for the same reason as RR_HEADER_GAP.
 */
export const RR_STATE_TOP_GAP = Math.round(180 - LOGO_HEADER_PAD);

/** Figma 7128:7468: the Echo Signature loading heading, 85 below the header. */
export const RR_LOADING_TOP_GAP = Math.round(85 - LOGO_HEADER_PAD);

/**
 * Figma 7128:10048: the landing fail state (RESULTS NOT AVAILABLE) starts its
 * heading 110 below the header frame — not the 180 of the other state layouts.
 */
export const RR_FAIL_TOP_GAP = Math.round(110 - LOGO_HEADER_PAD);
