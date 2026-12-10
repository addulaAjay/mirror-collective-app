/**
 * Echo Map layout (handoff V1.1 §9 "Map encoding") on the Dev-Master
 * 7128:2747 ("Group 142") structure:
 *
 *  - YOU sits inside six thin concentric guide rings (Figma's 16pt steps).
 *  - Each active family has its own ring, and distance encodes intensity only:
 *      ringRadius = outer − intensity_score × (outer − inner)
 *    over Figma's coloured-ring band (56–88pt), so the strongest pattern's
 *    ring is closest to YOU. Trend never moves a ring.
 *  - Each family's node sits in its fixed Figma slot outside that band
 *    (7128:2764–2790) and is joined to its own ring by a short radial
 *    connector — §9's "tangential label placement without changing intensity
 *    semantics". Slots are stable per family and never overlap, so no
 *    collision pass is needed.
 *
 * Pure and deterministic. Coordinates are measured from the field's top-left
 * corner; screen angles: 0° = right, 90° = down.
 */

import type { LoopFamily, LoopV11 } from './types';

/** Dev-Master 7128:2747, in Figma points. */
export const FIGMA_MAP = {
  width: 345,
  height: 452,
  /** YOU's centre (7128:2755). */
  centreX: 173,
  centreY: 202,
  /** Family node diameter (7128:2773). */
  node: 100,
  /** YOU disc radius (7128:2755). */
  you: 40,
  /** Coloured family-ring band (7128:2752–2754: r 56, 72, 88). */
  ringInner: 56,
  ringOuter: 88,
  /** Every ring in Frame 594 → 588 (7128:2749–2754). */
  guideRadii: [56, 72, 88, 104, 120, 136],
} as const;

/** Node centre relative to YOU's centre, in Figma points (7128:2764–2790). */
export const FAMILY_SLOT: Readonly<
  Record<LoopFamily, { dx: number; dy: number }>
> = {
  // Figma's Overwhelm frame is 98 tall (centre −153); −152 keeps the 100pt
  // node inside the field.
  overwhelm: { dx: 0, dy: -152 },
  pressure: { dx: 120, dy: -70 },
  agency: { dx: 122, dy: 160 },
  transition: { dx: -6, dy: 200 },
  grief: { dx: -123, dy: 132 },
  self_silencing: { dx: -111, dy: -138 },
};

export interface MapGeometry {
  width: number;
  height: number;
  centreX: number;
  centreY: number;
  nodeSize: number;
  youRadius: number;
  ringInner: number;
  ringOuter: number;
  guideRadii: readonly number[];
}

export interface Connector {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface OrbitPlacement {
  loop: LoopV11;
  /** Radius of the family's ring around YOU (intensity). */
  ringRadius: number;
  /** Screen angle of the node from YOU, degrees in (−180, 180]. */
  angleDeg: number;
  /** Node centre. */
  x: number;
  y: number;
  /** From the family ring to the node's edge, along the node's angle. */
  connector: Connector;
}

/** The Figma field scaled to `width` (every length scales the same). */
export function mapGeometry(width: number): MapGeometry {
  const k = width / FIGMA_MAP.width;
  return {
    width,
    height: FIGMA_MAP.height * k,
    centreX: FIGMA_MAP.centreX * k,
    centreY: FIGMA_MAP.centreY * k,
    nodeSize: FIGMA_MAP.node * k,
    youRadius: FIGMA_MAP.you * k,
    ringInner: FIGMA_MAP.ringInner * k,
    ringOuter: FIGMA_MAP.ringOuter * k,
    guideRadii: FIGMA_MAP.guideRadii.map(r => r * k),
  };
}

export function orbitRadius(
  intensity: number,
  inner: number,
  outer: number,
): number {
  const score = Number.isFinite(intensity)
    ? Math.min(1, Math.max(0, intensity))
    : 0;
  return outer - score * (outer - inner);
}

/** Node centre for a family's slot on this geometry. */
export function slotCentre(
  family: LoopFamily,
  g: MapGeometry,
): { x: number; y: number } {
  const k = g.width / FIGMA_MAP.width;
  const { dx, dy } = FAMILY_SLOT[family];
  return { x: g.centreX + dx * k, y: g.centreY + dy * k };
}

/** Radial line from `fromRadius` to the edge of a node centred at (x, y). */
export function radialConnector(
  x: number,
  y: number,
  fromRadius: number,
  g: MapGeometry,
): Connector {
  const dx = x - g.centreX;
  const dy = y - g.centreY;
  const dist = Math.hypot(dx, dy);
  const ux = dx / dist;
  const uy = dy / dist;
  const end = Math.max(fromRadius, dist - g.nodeSize / 2);
  return {
    x1: g.centreX + fromRadius * ux,
    y1: g.centreY + fromRadius * uy,
    x2: g.centreX + end * ux,
    y2: g.centreY + end * uy,
  };
}

/** One ring + node + connector per loop, in the backend order. */
export function layoutOrbits(
  loops: readonly LoopV11[],
  g: MapGeometry,
): OrbitPlacement[] {
  return loops.map(loop => {
    const { x, y } = slotCentre(loop.loop_family, g);
    const ringRadius = orbitRadius(
      loop.intensity_score,
      g.ringInner,
      g.ringOuter,
    );
    return {
      loop,
      ringRadius,
      angleDeg: (Math.atan2(y - g.centreY, x - g.centreX) * 180) / Math.PI,
      x,
      y,
      connector: radialConnector(x, y, ringRadius, g),
    };
  });
}
