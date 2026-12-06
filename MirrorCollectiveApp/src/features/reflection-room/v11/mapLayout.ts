/**
 * Echo Map orbit layout (handoff V1.1 §9 "Map encoding").
 *
 *  - Distance encodes intensity only:
 *      radius = outer − intensity_score × (outer − inner)
 *    so the strongest pattern sits closest to YOU. Trend never moves a node.
 *  - Angle is stable per family (a fixed home slot, 60° apart, matching the
 *    Dev-Master 7128:2411 arrangement), so a family stays in the same place
 *    whichever other families are active.
 *  - Collisions are resolved by moving angles apart — never by changing the
 *    radius. If relaxing from the home angles does not settle, the families
 *    are swept round from the first slot with every neighbour gap at least
 *    its required separation; if even that cannot fit (the separations add up
 *    to more than 360°), families are spread evenly in their home order.
 *
 * Pure and deterministic; every coordinate is a node centre measured from the
 * field's top-left corner. Screen-space angles: 0° = right, 90° = down.
 */

import type { LoopFamily, LoopV11 } from './types';

export interface MapGeometry {
  /** Side of the square field. */
  size: number;
  /** Diameter of a family node. */
  nodeSize: number;
  /** Radius of the YOU disc in the centre. */
  youRadius: number;
  /** Minimum clear space between a node and YOU or another node. */
  gap: number;
}

export interface OrbitPlacement {
  loop: LoopV11;
  /** Distance from YOU's centre to the node's centre. */
  radius: number;
  /** Screen angle in degrees, normalised to (−180, 180]. */
  angleDeg: number;
  x: number;
  y: number;
}

/** Home slots, clockwise from the top (Dev-Master 7128:2411). */
export const FAMILY_HOME_ANGLE: Readonly<Record<LoopFamily, number>> = {
  overwhelm: -90,
  pressure: -30,
  agency: 30,
  transition: 90,
  grief: 150,
  self_silencing: -150,
};

const RELAX_ITERATIONS = 200;
const EPSILON = 1e-6;

export function orbitBounds(g: MapGeometry): { inner: number; outer: number } {
  const half = g.nodeSize / 2;
  const inner = g.youRadius + half + g.gap;
  const outer = Math.max(inner, g.size / 2 - half);
  return { inner, outer };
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

function normalise(deg: number): number {
  const d = ((((deg + 180) % 360) + 360) % 360) - 180;
  return d === -180 ? 180 : d;
}

/** Smallest angle (degrees) at which two nodes on these orbits stop touching. */
function minSeparation(r1: number, r2: number, clearance: number): number {
  const cos = (r1 * r1 + r2 * r2 - clearance * clearance) / (2 * r1 * r2);
  if (cos >= 1) return 0;
  if (cos <= -1) return 180;
  return (Math.acos(cos) * 180) / Math.PI;
}

interface Slot {
  index: number;
  radius: number;
  angle: number; // unwrapped degrees, sorted ascending
}

/** Smallest angle each slot needs to its clockwise neighbour (wrapping). */
function requiredSeparations(
  slots: readonly Slot[],
  clearance: number,
): number[] {
  const n = slots.length;
  return slots.map((s, i) =>
    minSeparation(s.radius, slots[(i + 1) % n].radius, clearance),
  );
}

function fits(needed: readonly number[]): boolean {
  return needed.reduce((a, b) => a + b, 0) <= 360 + EPSILON;
}

/** Angular gap from slot i to its clockwise neighbour (the last one wraps). */
function gapAfter(angles: readonly number[], i: number): number {
  const j = (i + 1) % angles.length;
  return j === 0 ? angles[0] + 360 - angles[i] : angles[j] - angles[i];
}

/** True when every neighbour pair, including the wrap pair, clears. */
function settled(
  angles: readonly number[],
  needed: readonly number[],
): boolean {
  if (angles.length < 2) return true;
  return needed.every((need, i) => gapAfter(angles, i) >= need - EPSILON);
}

/**
 * Push neighbouring slots apart from their home angles until each pair
 * clears. Null if the pushes have not settled within RELAX_ITERATIONS, so a
 * tight-but-feasible orbit never returns overlapping nodes.
 */
function relax(
  slots: readonly Slot[],
  needed: readonly number[],
  iterations: number,
): Slot[] | null {
  const n = slots.length;
  let angles = slots.map(s => s.angle);
  for (let iter = 0; iter < iterations && n > 1; iter++) {
    const next = [...angles];
    let moved = false;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const short = needed[i] - gapAfter(angles, i);
      if (short > EPSILON) {
        next[i] -= short / 2;
        next[j] += short / 2;
        moved = true;
      }
    }
    angles = next;
    if (!moved) break;
  }
  if (!settled(angles, needed)) return null;
  return slots.map((s, i) => ({ ...s, angle: angles[i] }));
}

/**
 * Direct solution when relaxing does not settle: keep the first slot at its
 * home angle and sweep clockwise, giving each pair its required separation
 * plus an equal share of the spare angle. Requires fits(needed).
 */
function sweep(slots: readonly Slot[], needed: readonly number[]): Slot[] {
  const spare = (360 - needed.reduce((a, b) => a + b, 0)) / slots.length;
  let angle = slots[0]?.angle ?? 0;
  return slots.map((s, i) => {
    const placed = { ...s, angle };
    angle += needed[i] + spare;
    return placed;
  });
}

function evenlySpread(slots: readonly Slot[]): Slot[] {
  const step = 360 / slots.length;
  const start = slots[0]?.angle ?? 0;
  return slots.map((s, i) => ({ ...s, angle: start + i * step }));
}

/**
 * Place each loop on its intensity orbit. `relaxIterations` caps the
 * angle-relaxation pass (tests lower it to exercise the sweep fallback).
 */
export function layoutOrbits(
  loops: readonly LoopV11[],
  g: MapGeometry,
  relaxIterations: number = RELAX_ITERATIONS,
): OrbitPlacement[] {
  const { inner, outer } = orbitBounds(g);
  const centre = g.size / 2;
  const clearance = g.nodeSize + g.gap;

  const slots: Slot[] = loops
    .map((loop, index) => ({
      index,
      radius: orbitRadius(loop.intensity_score, inner, outer),
      angle: FAMILY_HOME_ANGLE[loop.loop_family],
    }))
    .sort((a, b) => a.angle - b.angle || a.index - b.index);

  const needed = requiredSeparations(slots, clearance);
  const placed = !fits(needed)
    ? evenlySpread(slots)
    : relax(slots, needed, relaxIterations) ?? sweep(slots, needed);
  const byIndex = new Map(placed.map(s => [s.index, s]));

  return loops.map((loop, index) => {
    const slot = byIndex.get(index) as Slot;
    const rad = (slot.angle * Math.PI) / 180;
    return {
      loop,
      radius: slot.radius,
      angleDeg: normalise(slot.angle),
      x: centre + slot.radius * Math.cos(rad),
      y: centre + slot.radius * Math.sin(rad),
    };
  });
}
