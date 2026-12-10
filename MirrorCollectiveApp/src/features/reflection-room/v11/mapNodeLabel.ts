/**
 * Echo Map node labels (Dev-Master 7128:2770 / 2774 / 2779 / 2765 / 2788 /
 * 2791): Cormorant 20/24 in a 100pt node; Self-silencing 18/17 on two lines.
 *
 * The size is computed here, once, instead of with iOS adjustsFontSizeToFit.
 * On the new architecture iOS ignores `minimumFontScale` and fits text with a
 * 4pt floor (RCTTextLayoutManager uses `minimumFontSize`, default 4), so when
 * the first layout box came out a fraction short the label shrank to a few
 * points ("Overwhelm" on 2 of 16 cold launches). A fixed size cannot shrink.
 *
 * Large text: the label grows with the system text size up to the app cap,
 * but never past the size at which its widest line still fits the node. The
 * node's accessibility label always carries the full name.
 */

import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import { displayLoopName } from '../copy/strings';

import type { LoopFamily } from './types';

/** Figma node diameter the type sizes below belong to. */
const FIGMA_NODE = 100;

/** Figma type per family: size / line height at a 100pt node. */
const FIGMA_TYPE: Readonly<
  Record<LoopFamily, { size: number; lineHeight: number }>
> = {
  overwhelm: { size: 20, lineHeight: 24 },
  pressure: { size: 20, lineHeight: 24 },
  agency: { size: 20, lineHeight: 24 },
  transition: { size: 20, lineHeight: 24 },
  grief: { size: 20, lineHeight: 24 },
  // 7128:2788: 18 on a 16.56 line; 17 keeps the two lines from touching.
  self_silencing: { size: 18, lineHeight: 17 },
};

/**
 * Width of each family's widest label line per point of font size, measured
 * from CormorantGaramond-Regular (the bundled heading font). "Self-silencing"
 * is measured on "silencing", its wider line.
 */
export const LABEL_WIDTH_EM: Readonly<Record<LoopFamily, number>> = {
  overwhelm: 4.571,
  transition: 4.152,
  self_silencing: 3.44,
  pressure: 3.256,
  agency: 2.918,
  grief: 2.063,
};

/** Share of the node width a label line may use (room for the 0.5 border). */
export const NODE_LABEL_FILL = 0.96;

/** One word per line; a hyphenated name wraps after its hyphen. */
export function nodeLabelText(family: LoopFamily): {
  text: string;
  lines: number;
} {
  const text = displayLoopName(family).replace('-', '-\n');
  return { text, lines: text.split('\n').length };
}

/**
 * Font size and line height for a family's label on a node of `nodeSize`
 * points at system text scale `fontScale` (PixelRatio.getFontScale()).
 */
export function nodeLabelFont(
  family: LoopFamily,
  nodeSize: number,
  fontScale: number,
): { fontSize: number; lineHeight: number } {
  const { size, lineHeight } = FIGMA_TYPE[family];
  const k = nodeSize / FIGMA_NODE;
  const scale = Math.min(
    Number.isFinite(fontScale) && fontScale > 0 ? fontScale : 1,
    MAX_FONT_SIZE_MULTIPLIER,
  );
  const fit = (nodeSize * NODE_LABEL_FILL) / LABEL_WIDTH_EM[family];
  const fontSize = Math.min(size * k * scale, Math.max(size * k, fit));
  return { fontSize, lineHeight: fontSize * (lineHeight / size) };
}
