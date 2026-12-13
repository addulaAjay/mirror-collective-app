/**
 * Echo Map layout (handoff V1.1 §9 "Map encoding") on the Dev-Master
 * 7128:2747 ("Group 142") structure:
 *
 *  - YOU sits inside Figma's six fixed circles (7128:2749–2754, r 56–136 in
 *    16pt steps). They are static: no pattern adds, moves or recolours one.
 *  - Each pattern attaches to ONE circle, chosen by intensity only:
 *      r = outer − intensity_score × (outer − inner)   (inner 56, outer 136)
 *    snapped to the nearest circle (exact ties go inward), so the strongest
 *    pattern is innermost. Equal intensity may share a circle. Trend never
 *    chooses a circle.
 *  - Each family's node sits in its fixed Figma slot (7128:2764–2790) and is
 *    joined to its circle by a short radial connector — §9's "tangential
 *    label placement without changing intensity semantics". Slots are stable
 *    per family and never overlap, so no collision pass is needed. Where a
 *    circle passes under a node (outer circles at the Overwhelm / Pressure
 *    slots) the connector has zero length.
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
  /** Intensity band (§9 inner / outer): the innermost and outermost circle. */
  ringInner: 56,
  ringOuter: 136,
  /** The six circles, inner to outer (7128:2754 → 7128:2749). */
  circleRadii: [56, 72, 88, 104, 120, 136],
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

/**
 * Loading skeleton (Dev-Master 7128:3134): the same six slot positions as
 * 7128:2411, but Figma puts a different family's icon in each (feather
 * upper-left, spiral top, flame upper-right, arrow lower-left, drop bottom,
 * candle lower-right), so the icons move when the data arrives
 * (FIGMA_VS_HANDOFF #3). `ring` is the index into `circleRadii` of the amber
 * ring each connector leaves from (7128:3476–3481). Node centres relative to
 * YOU, in Figma points (7128:3482–3501).
 */
export const SKELETON_SLOT: Readonly<
  Record<LoopFamily, { dx: number; dy: number; ring: number }>
> = {
  self_silencing: { dx: -111, dy: -138, ring: 3 }, // 7128:3497, Line 19
  transition: { dx: 0, dy: -152, ring: 1 }, // 7128:3489, Line 20
  pressure: { dx: 117, dy: -69, ring: 0 }, // 7128:3491, Line 15
  agency: { dx: -123, dy: 132, ring: 2 }, // 7128:3495, Line 17
  overwhelm: { dx: -6, dy: 199, ring: 4 }, // 7128:3501 (98 tall), Line 16
  grief: { dx: 122, dy: 160, ring: 5 }, // 7128:3482, Line 18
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
  circleRadii: readonly number[];
}

export interface Connector {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface OrbitPlacement {
  loop: LoopV11;
  /** Radius of the circle the pattern attaches to (one of `circleRadii`). */
  circleRadius: number;
  /** Screen angle of the node from YOU, degrees in (−180, 180]. */
  angleDeg: number;
  /** Node centre. */
  x: number;
  y: number;
  /** From the pattern's circle to the node's edge, along the node's angle. */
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
    circleRadii: FIGMA_MAP.circleRadii.map(r => r * k),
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

/** Ties within this distance count as exact midpoints and snap inward. */
const SNAP_EPSILON = 1e-6;

/**
 * The circle nearest `radius`. Exact ties go to the inner circle, so a
 * pattern on a midpoint reads as the stronger of the two.
 */
export function snapToCircle(
  radius: number,
  circles: readonly number[],
): number {
  return circles.reduce((best, r) =>
    Math.abs(r - radius) < Math.abs(best - radius) - SNAP_EPSILON ? r : best,
  );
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

export interface SkeletonNode {
  family: LoopFamily;
  /** Node centre. */
  x: number;
  y: number;
  /** From the slot's ring to the node's edge. */
  connector: Connector;
}

/** The loading skeleton's six nodes and connectors (7128:3134). */
export function layoutSkeleton(g: MapGeometry): SkeletonNode[] {
  const k = g.width / FIGMA_MAP.width;
  return (Object.keys(SKELETON_SLOT) as LoopFamily[]).map(family => {
    const { dx, dy, ring } = SKELETON_SLOT[family];
    const x = g.centreX + dx * k;
    const y = g.centreY + dy * k;
    return {
      family,
      x,
      y,
      connector: radialConnector(x, y, g.circleRadii[ring], g),
    };
  });
}

/** One circle + node + connector per loop, in the backend order. */
export function layoutOrbits(
  loops: readonly LoopV11[],
  g: MapGeometry,
): OrbitPlacement[] {
  return loops.map(loop => {
    const { x, y } = slotCentre(loop.loop_family, g);
    const circleRadius = snapToCircle(
      orbitRadius(loop.intensity_score, g.ringInner, g.ringOuter),
      g.circleRadii,
    );
    return {
      loop,
      circleRadius,
      angleDeg: (Math.atan2(y - g.centreY, x - g.centreX) * 180) / Math.PI,
      x,
      y,
      connector: radialConnector(x, y, circleRadius, g),
    };
  });
}
