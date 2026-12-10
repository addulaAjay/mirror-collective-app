/**
 * Loop-id → SVG mapping for Echo Signature cards and Echo Map per-loop
 * overlays. Sourced from the existing `reflection-room-ech0-map-assets`
 * pack. The 6th V1 loop (`transition`) doesn't have a dedicated icon yet
 * (Tier 3 design ask) — fall back to a generic placeholder until the
 * design ships.
 */

import {
  AGENCY_ICON_SVG,
  GRIEF_ICON_SVG,
  OVERWHELM_ICON_SVG,
  PRESSURE_ICON_SVG,
  SELF_SILENCING_ICON_SVG,
} from '@assets/reflection-room-ech0-map-assets/ReflectionRoomEchoMapAssets';

import type { LoopId } from '../types/ids';

// Generic placeholder for `transition` until the dedicated icon ships.
// Same outer 100×100 viewBox so it slots into the existing card layout.
const TRANSITION_PLACEHOLDER_SVG = `<svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="50" cy="50" r="36" stroke="#f2e2b1" stroke-width="2" stroke-dasharray="6 4" fill="none" opacity="0.6"/>
  <path d="M30 50 L70 50 M62 42 L70 50 L62 58" stroke="#f2e2b1" stroke-width="2" fill="none" stroke-linecap="round"/>
</svg>`;

const LOOP_ICON_SVG: Record<LoopId, string> = {
  pressure: PRESSURE_ICON_SVG,
  overwhelm: OVERWHELM_ICON_SVG,
  grief: GRIEF_ICON_SVG,
  self_silencing: SELF_SILENCING_ICON_SVG,
  agency: AGENCY_ICON_SVG,
  transition: TRANSITION_PLACEHOLDER_SVG,
};

export function loopIconXml(loopId: LoopId): string {
  return LOOP_ICON_SVG[loopId];
}

// ---------------------------------------------------------------------------
// Echo Signature card icons (Figma 7938:2852 / 7938:2860 / 7938:2869)
// ---------------------------------------------------------------------------

/**
 * Glyph bounds of each shared SVG, in its own user units (measured by
 * rasterising the art). The shared viewBoxes leave glow room around the glyph
 * for the Map; the Signature card crops to the glyph so it fills a Figma-sized
 * box. The Map and practice overlay keep the shared viewBoxes.
 */
const GLYPH_VIEWBOX: Record<LoopId, string> = {
  grief: '40 19 19.2 61.1',
  pressure: '30 21 40 57.1',
  overwhelm: '146 371 40 61',
  agency: '9.7 32.7 79.6 34.6',
  self_silencing: '26 25 48 48',
  transition: '13 13 74 74',
};

/** Figma icon frames are 40pt tall and as wide as the glyph. */
const ICON_BOX_MAX = 40;
/** Boxes taken from Figma where a card exists. */
const FIGMA_ICON_BOX: Partial<Record<LoopId, IconBox>> = {
  overwhelm: { width: 26, height: 40 },
  pressure: { width: 28, height: 40 },
  grief: { width: 13, height: 40 },
};

export interface IconBox {
  width: number;
  height: number;
}

/**
 * Icon box (unscaled pt) for the Signature card: Figma's frame where one
 * exists, otherwise 40 on the long side with the glyph's aspect ratio.
 */
export function signatureIconBox(loopId: LoopId): IconBox {
  const figma = FIGMA_ICON_BOX[loopId];
  if (figma) return figma;
  const [, , w, h] = GLYPH_VIEWBOX[loopId].split(' ').map(Number);
  const ratio = w / h;
  return ratio > 1
    ? {
        width: ICON_BOX_MAX,
        height: Math.round((ICON_BOX_MAX / ratio) * 10) / 10,
      }
    : {
        width: Math.round(ICON_BOX_MAX * ratio * 10) / 10,
        height: ICON_BOX_MAX,
      };
}

/** The family SVG with its viewBox cropped to the glyph. */
export function signatureIconXml(loopId: LoopId): string {
  return LOOP_ICON_SVG[loopId].replace(
    /viewBox="[^"]*"/,
    `viewBox="${GLYPH_VIEWBOX[loopId]}"`,
  );
}

/**
 * Echo Map node icon boxes (unscaled pt, for a 100pt node) from Dev-Master
 * 7128:2747: 7128:2771 drop 40×61, 7128:2775 flame 40×57.1, 7128:2780 candle
 * 19.1×61.1, 7128:2789 / 2792 48×48, 7128:2766 arrow 77×32. Drawn with
 * `signatureIconXml` (cropped to the glyph) so the art fills the box.
 */
const MAP_ICON_BOX: Readonly<Record<LoopId, IconBox>> = {
  overwhelm: { width: 40, height: 61 },
  pressure: { width: 40, height: 57.1 },
  grief: { width: 19.1, height: 61.1 },
  self_silencing: { width: 48, height: 48 },
  transition: { width: 48, height: 48 },
  agency: { width: 77, height: 32 },
};

export function mapIconBox(loopId: LoopId): IconBox {
  return MAP_ICON_BOX[loopId];
}
