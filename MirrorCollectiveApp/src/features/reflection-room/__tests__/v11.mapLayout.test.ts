/**
 * Echo Map layout (handoff V1.1 §9 "Map encoding" on the Dev-Master 7128:2747
 * structure): YOU inside Figma's six circles (r 56–136). Each pattern attaches
 * to one circle chosen by intensity:
 *   r = outer − intensity × (outer − inner)   (inner 56, outer 136)
 * snapped to the nearest circle, so the strongest pattern is innermost. Each
 * node stays at its fixed Figma slot and is joined to its circle by a short
 * radial connector.
 */
import fourMixed from '../v11/__fixtures__/four_mixed.json';
import section6 from '../v11/__fixtures__/section6_rising_high.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import {
  FAMILY_SLOT,
  FIGMA_MAP,
  layoutOrbits,
  layoutSkeleton,
  mapGeometry,
  orbitRadius,
  SKELETON_SLOT,
  snapToCircle,
  type MapGeometry,
  type OrbitPlacement,
} from '../v11/mapLayout';
import { parseSnapshot } from '../v11/parseSnapshot';
import { LOOP_FAMILIES, type LoopV11 } from '../v11/types';

const FIGMA: MapGeometry = mapGeometry(FIGMA_MAP.width);

function loopsOf(raw: unknown): LoopV11[] {
  return parseSnapshot(raw).loops;
}

function withIntensity(loop: LoopV11, intensity_score: number): LoopV11 {
  return { ...loop, intensity_score };
}

function nodeDistance(p: OrbitPlacement, g: MapGeometry): number {
  return Math.hypot(p.x - g.centreX, p.y - g.centreY);
}

function minPairDistance(ps: readonly OrbitPlacement[]): number {
  let min = Infinity;
  ps.forEach((a, i) =>
    ps.slice(i + 1).forEach(b => {
      min = Math.min(min, Math.hypot(a.x - b.x, a.y - b.y));
    }),
  );
  return min;
}

describe('mapGeometry', () => {
  it('is the Figma field at 345pt', () => {
    expect(FIGMA).toEqual({
      width: 345,
      height: 452,
      centreX: 173,
      centreY: 202,
      nodeSize: 100,
      youRadius: 40,
      ringInner: 56,
      ringOuter: 136,
      circleRadii: [56, 72, 88, 104, 120, 136],
    });
  });

  it('scales every length with the field width', () => {
    const g = mapGeometry(345 / 2);
    expect(g.height).toBeCloseTo(226);
    expect(g.nodeSize).toBeCloseTo(50);
    expect(g.ringOuter).toBeCloseTo(68);
    expect(g.circleRadii).toHaveLength(6);
    expect(g.circleRadii[0]).toBeCloseTo(28);
  });

  it('has six circles around YOU, spanning the intensity band', () => {
    expect(FIGMA.circleRadii).toHaveLength(6);
    expect(FIGMA.circleRadii[0]).toBe(FIGMA.ringInner);
    expect(FIGMA.circleRadii[5]).toBe(FIGMA.ringOuter);
    FIGMA.circleRadii.forEach(r => {
      expect(r).toBeGreaterThan(FIGMA.youRadius);
      expect(r).toBeLessThan(FIGMA.width / 2);
    });
  });
});

describe('orbitRadius', () => {
  const inner = 56;
  const outer = 136;

  it('puts the strongest pattern closest to YOU', () => {
    expect(orbitRadius(1, inner, outer)).toBe(inner);
    expect(orbitRadius(0, inner, outer)).toBe(outer);
    expect(orbitRadius(0.5, inner, outer)).toBe(96);
  });

  it('is strictly closer for higher intensity', () => {
    expect(orbitRadius(0.75, inner, outer)).toBeLessThan(
      orbitRadius(0.43, inner, outer),
    );
  });

  it('clamps out-of-range or non-finite scores', () => {
    expect(orbitRadius(1.4, inner, outer)).toBe(inner);
    expect(orbitRadius(-0.2, inner, outer)).toBe(outer);
    expect(orbitRadius(Number.NaN, inner, outer)).toBe(outer);
  });
});

describe('snapToCircle', () => {
  const circles = FIGMA.circleRadii;

  it('returns the nearest of the six circles', () => {
    expect(snapToCircle(56, circles)).toBe(56);
    expect(snapToCircle(76, circles)).toBe(72);
    expect(snapToCircle(84, circles)).toBe(88);
    expect(snapToCircle(98.4, circles)).toBe(104);
    expect(snapToCircle(101.6, circles)).toBe(104);
    expect(snapToCircle(130, circles)).toBe(136);
  });

  it('breaks an exact tie inward (towards the stronger end)', () => {
    expect(snapToCircle(80, circles)).toBe(72);
    expect(snapToCircle(128, circles)).toBe(120);
    // Floating-point noise around a midpoint still snaps inward.
    expect(snapToCircle(136 - 0.7 * 80, circles)).toBe(72);
  });

  it('clamps radii outside the band to the inner or outer circle', () => {
    expect(snapToCircle(10, circles)).toBe(56);
    expect(snapToCircle(500, circles)).toBe(136);
  });
});

describe('FAMILY_SLOT', () => {
  it('gives every family its own slot in the Figma order, clockwise from the top', () => {
    const angle = (f: (typeof LOOP_FAMILIES)[number]) =>
      (Math.atan2(FAMILY_SLOT[f].dy, FAMILY_SLOT[f].dx) * 180) / Math.PI;
    const order = [
      'overwhelm',
      'pressure',
      'agency',
      'transition',
      'grief',
      'self_silencing',
    ] as const;
    // Unwrap from the top (−90°) and check strictly increasing.
    const unwrapped = order.map(f => {
      const a = angle(f);
      return a < -90 ? a + 360 : a;
    });
    unwrapped.forEach((a, i) => {
      if (i > 0) expect(a).toBeGreaterThan(unwrapped[i - 1]);
    });
    expect(new Set(LOOP_FAMILIES.map(f => FAMILY_SLOT[f])).size).toBe(6);
  });
});

describe('layoutOrbits', () => {
  it('attaches a pattern to the circle nearest its intensity radius, node in its slot', () => {
    const [p] = layoutOrbits(loopsOf(section6), FIGMA);
    expect(p.loop.loop_family).toBe('overwhelm');
    // 0.75 → 136 − 60 = 76 → circle 72.
    expect(p.circleRadius).toBe(72);
    expect(p.x).toBeCloseTo(173);
    expect(p.y).toBeCloseTo(50);
    expect(p.angleDeg).toBeCloseTo(-90);
  });

  it('keeps the backend order and one placement per loop', () => {
    const loops = loopsOf(sixFamilies);
    const ps = layoutOrbits(loops, FIGMA);
    expect(ps.map(p => p.loop.loop_family)).toEqual(
      loops.map(l => l.loop_family),
    );
  });

  it('places stronger families on circles closer to YOU; equal intensity shares a circle', () => {
    const ps = layoutOrbits(loopsOf(sixFamilies), FIGMA);
    const circle = (f: string) =>
      ps.find(p => p.loop.loop_family === f)?.circleRadius ?? NaN;
    expect(circle('grief')).toBeLessThan(circle('agency'));
    expect(circle('grief')).toBe(circle('overwhelm'));
    expect(
      Object.fromEntries(ps.map(p => [p.loop.loop_family, p.circleRadius])),
    ).toEqual({
      grief: 72,
      overwhelm: 72,
      pressure: 72,
      self_silencing: 104,
      transition: 104,
      agency: 104,
    });
  });

  it('only ever attaches to one of the six circles', () => {
    const base = loopsOf(section6)[0];
    for (let i = 0; i <= 100; i += 1) {
      const [p] = layoutOrbits([withIntensity(base, i / 100)], FIGMA);
      expect(FIGMA.circleRadii).toContain(p.circleRadius);
    }
  });

  it('spreads patterns across all six circles, strongest innermost', () => {
    const loops = loopsOf(sixFamilies).map((l, i) =>
      withIntensity(l, 1 - i * 0.2),
    );
    const ps = layoutOrbits(loops, FIGMA);
    expect(ps.map(p => p.circleRadius)).toEqual([56, 72, 88, 104, 120, 136]);
  });

  it('never moves a node with intensity: the slot is fixed per family', () => {
    const [weak] = layoutOrbits(
      [withIntensity(loopsOf(section6)[0], 0)],
      FIGMA,
    );
    const [strong] = layoutOrbits(
      [withIntensity(loopsOf(section6)[0], 1)],
      FIGMA,
    );
    expect([weak.x, weak.y]).toEqual([strong.x, strong.y]);
    expect(weak.circleRadius).toBe(136);
    expect(strong.circleRadius).toBe(56);
  });

  it('gives a family the same slot whichever other families are present', () => {
    const four = layoutOrbits(loopsOf(fourMixed), FIGMA);
    const six = layoutOrbits(loopsOf(sixFamilies), FIGMA);
    const grief4 = four.find(p => p.loop.loop_family === 'grief');
    const grief6 = six.find(p => p.loop.loop_family === 'grief');
    expect([grief4?.x, grief4?.y]).toEqual([grief6?.x, grief6?.y]);
  });

  it('keeps every node outside the three coloured circles and inside the field', () => {
    const all = loopsOf(sixFamilies).map(l => withIntensity(l, 0));
    const ps = layoutOrbits(all, FIGMA);
    const half = FIGMA.nodeSize / 2;
    ps.forEach(p => {
      expect(nodeDistance(p, FIGMA) - half).toBeGreaterThanOrEqual(
        FIGMA.circleRadii[2],
      );
      expect(p.x - half).toBeGreaterThanOrEqual(-0.001);
      expect(p.y - half).toBeGreaterThanOrEqual(-0.001);
      expect(p.x + half).toBeLessThanOrEqual(FIGMA.width + 0.001);
      expect(p.y + half).toBeLessThanOrEqual(FIGMA.height + 0.001);
    });
  });

  it('never overlaps two nodes', () => {
    const ps = layoutOrbits(loopsOf(sixFamilies), FIGMA);
    expect(minPairDistance(ps)).toBeGreaterThanOrEqual(FIGMA.nodeSize);
  });

  it('joins each node to its circle with a radial connector', () => {
    const ps = layoutOrbits(loopsOf(sixFamilies), FIGMA);
    ps.forEach(p => {
      const { x1, y1, x2, y2 } = p.connector;
      const start = Math.hypot(x1 - FIGMA.centreX, y1 - FIGMA.centreY);
      const end = Math.hypot(x2 - FIGMA.centreX, y2 - FIGMA.centreY);
      expect(start).toBeCloseTo(p.circleRadius);
      expect(end).toBeCloseTo(nodeDistance(p, FIGMA) - FIGMA.nodeSize / 2);
      // On the line from YOU through the node centre.
      const cross =
        (x2 - x1) * (p.y - FIGMA.centreY) - (y2 - y1) * (p.x - FIGMA.centreX);
      expect(Math.abs(cross)).toBeLessThan(0.01);
    });
  });

  it('never runs a connector inward when the circle passes under the node', () => {
    // Overwhelm's node edge is 102pt from YOU; a weak pattern snaps to 136.
    const [p] = layoutOrbits([withIntensity(loopsOf(section6)[0], 0)], FIGMA);
    expect(p.circleRadius).toBe(136);
    const { x1, y1, x2, y2 } = p.connector;
    expect(Math.hypot(x2 - x1, y2 - y1)).toBeCloseTo(0);
  });

  it('is deterministic and scales with the field', () => {
    const loops = loopsOf(sixFamilies);
    const small = mapGeometry(329);
    expect(layoutOrbits(loops, small)).toEqual(layoutOrbits(loops, small));
    const [big] = layoutOrbits(loops, FIGMA);
    const [scaled] = layoutOrbits(loops, small);
    const k = 329 / 345;
    expect(scaled.x).toBeCloseTo(big.x * k);
    expect(scaled.circleRadius).toBeCloseTo(big.circleRadius * k);
  });
});

// Dev-Master 7128:3134 (Echo Map loading): the same six slot positions as
// 7128:2411 but a different family in each, and each connector leaves from
// its own amber ring (Lines 15–20).
describe('layoutSkeleton (7128:3134)', () => {
  const nodes = layoutSkeleton(FIGMA);
  const at = (f: (typeof LOOP_FAMILIES)[number]) =>
    nodes.find(n => n.family === f)!;
  const rel = (f: (typeof LOOP_FAMILIES)[number]) => ({
    dx: at(f).x - FIGMA.centreX,
    dy: at(f).y - FIGMA.centreY,
  });

  it('draws one node per family', () => {
    expect(nodes.map(n => n.family).sort()).toEqual([...LOOP_FAMILIES].sort());
  });

  it('uses the 3134 icon order, not the populated map slots', () => {
    // feather upper-left, spiral top, flame upper-right,
    // arrow lower-left, drop bottom, candle lower-right.
    expect(rel('self_silencing')).toEqual({ dx: -111, dy: -138 });
    expect(rel('transition')).toEqual({ dx: 0, dy: -152 });
    expect(rel('pressure')).toEqual({ dx: 117, dy: -69 });
    expect(rel('agency')).toEqual({ dx: -123, dy: 132 });
    expect(rel('overwhelm')).toEqual({ dx: -6, dy: 199 });
    expect(rel('grief')).toEqual({ dx: 122, dy: 160 });
    // The populated map keeps its own table.
    expect(FAMILY_SLOT.transition).toEqual({ dx: -6, dy: 200 });
  });

  it('starts each connector on its own ring and ends at the node edge', () => {
    const ring: Record<string, number> = {
      pressure: 56,
      transition: 72,
      agency: 88,
      self_silencing: 104,
      overwhelm: 120,
      grief: 136,
    };
    nodes.forEach(n => {
      const { x1, y1, x2, y2 } = n.connector;
      const start = Math.hypot(x1 - FIGMA.centreX, y1 - FIGMA.centreY);
      const end = Math.hypot(x2 - FIGMA.centreX, y2 - FIGMA.centreY);
      const dist = Math.hypot(n.x - FIGMA.centreX, n.y - FIGMA.centreY);
      expect(start).toBeCloseTo(ring[n.family]);
      expect(end).toBeCloseTo(dist - FIGMA.nodeSize / 2);
      expect(end).toBeGreaterThan(start);
    });
    expect(
      LOOP_FAMILIES.map(f => FIGMA.circleRadii[SKELETON_SLOT[f].ring]),
    ).toEqual(LOOP_FAMILIES.map(f => ring[f]));
  });

  it('keeps every node inside the field', () => {
    nodes.forEach(n => {
      expect(n.x - FIGMA.nodeSize / 2).toBeGreaterThanOrEqual(0);
      expect(n.x + FIGMA.nodeSize / 2).toBeLessThanOrEqual(FIGMA.width);
      expect(n.y - FIGMA.nodeSize / 2).toBeGreaterThanOrEqual(0);
      expect(n.y + FIGMA.nodeSize / 2).toBeLessThanOrEqual(FIGMA.height);
    });
  });

  it('scales with the field', () => {
    const small = mapGeometry(329);
    const k = 329 / 345;
    const [big] = layoutSkeleton(FIGMA);
    const [scaled] = layoutSkeleton(small);
    expect(scaled.x).toBeCloseTo(big.x * k);
    expect(scaled.y).toBeCloseTo(big.y * k);
  });
});
