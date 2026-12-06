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
 *    radius. If an orbit cannot fit all nodes, families are spread evenly in
 *    their home order.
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

/** Push neighbouring slots apart until each pair clears; null if impossible. */
function relax(slots: readonly Slot[], clearance: number): Slot[] | null {
  const n = slots.length;
  const needed = slots.map((s, i) =>
    minSeparation(s.radius, slots[(i + 1) % n].radius, clearance),
  );
  if (n > 1 && needed.reduce((a, b) => a + b, 0) > 360 + EPSILON) return null;

  let angles = slots.map(s => s.angle);
  for (let iter = 0; iter < RELAX_ITERATIONS; iter++) {
    const next = [...angles];
    let moved = false;
    for (let i = 0; i < n && n > 1; i++) {
      const j = (i + 1) % n;
      const gap = j === 0 ? angles[0] + 360 - angles[i] : angles[j] - angles[i];
      const short = needed[i] - gap;
      if (short > EPSILON) {
        next[i] -= short / 2;
        next[j] += short / 2;
        moved = true;
      }
    }
    angles = next;
    if (!moved) break;
  }
  return slots.map((s, i) => ({ ...s, angle: angles[i] }));
}

function evenlySpread(slots: readonly Slot[]): Slot[] {
  const step = 360 / slots.length;
  const start = slots[0]?.angle ?? 0;
  return slots.map((s, i) => ({ ...s, angle: start + i * step }));
}

export function layoutOrbits(
  loops: readonly LoopV11[],
  g: MapGeometry,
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

  const placed = relax(slots, clearance) ?? evenlySpread(slots);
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
