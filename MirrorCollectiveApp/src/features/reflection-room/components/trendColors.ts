/**
 * rr-1.1 trend → accent colour (handoff V1.1 §9 "Map encoding"): rising
 * amber, steady lavender, softening aqua; Building history (trend_state null)
 * neutral grey. Colour encodes trend only — never intensity or "goodness".
 *
 * Values are the Echo Signature card borders in Dev-Master 7128:6439
 * (7938:2850 / 7938:2858 / 7938:2867). Only amber has a Figma variable;
 * lavender and aqua are drawn as raw fills and Building history has no frame,
 * so it uses the Border/Subtle token. Token gaps are listed in
 * docs/visual-qa/reflection-room-echo-signature.md.
 */

import { palette } from '@theme';

import type { TrendState } from '../v11/types';

const TREND_COLORS: Readonly<Record<TrendState, string>> = {
  // Figma #c59d5f; Colour.Text.Heading is #c59e5f.
  rising: palette.gold.dark,
  steady: palette.trend.lavender,
  softening: palette.trend.aqua,
};

/** Neutral grey for "Building history" — Colour.Border.Subtle (#a3b3cc). */
const BUILDING_HISTORY_COLOR = palette.navy.light;

export function trendColor(trend: TrendState | null): string {
  return trend === null ? BUILDING_HISTORY_COLOR : TREND_COLORS[trend];
}

/** Node border strength: Figma's node edge is a faint 0.5pt line (7128:2773). */
const NODE_BORDER_ALPHA = 0.6;

function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Echo Map node border: the trend colour, softened to Figma's subtle edge. */
export function trendNodeBorder(trend: TrendState | null): string {
  return withAlpha(trendColor(trend), NODE_BORDER_ALPHA);
}
