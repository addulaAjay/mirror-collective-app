/**
 * Reflection Room landing (Figma 7128:3809) is drawn for an 852pt-tall frame.
 * On short phones (iPhone SE, 667pt) the column overflows and START ends up
 * below the fold of a scroll view with no indicator, so it reads as missing.
 * The archway art is the only flexible element: it gives up exactly the
 * overflow, down to a floor; below that the screen scrolls.
 */

/** Figma Frame 486: 317 x 300. */
export const LANDING_ART_WIDTH = 317;
export const LANDING_ART_HEIGHT = 300;
/** Smallest the archway may get before the screen scrolls instead. */
export const LANDING_ART_MIN_HEIGHT = 160;

interface FitInput {
  /** Art height the content was measured with. */
  artHeight: number;
  /** Scroll content height (includes the art at artHeight). */
  contentHeight: number;
  /** Scroll view viewport height. */
  viewportHeight: number;
}

/** Art height that makes the landing column fit its viewport. */
export function fitLandingArtHeight({
  artHeight,
  contentHeight,
  viewportHeight,
}: FitInput): number {
  if (contentHeight <= 0 || viewportHeight <= 0) return artHeight;
  const target = artHeight - (contentHeight - viewportHeight);
  return Math.floor(
    Math.min(LANDING_ART_HEIGHT, Math.max(LANDING_ART_MIN_HEIGHT, target)),
  );
}
