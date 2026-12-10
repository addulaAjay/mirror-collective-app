/**
 * Echo Map layout (handoff V1.1 §9 "Map encoding" on the Dev-Master 7128:2747
 * structure): YOU inside concentric rings, each family's ring at
 *   radius = outer − intensity × (outer − inner)
 * and each family's node at its fixed Figma slot outside the ring band,
 * joined to its own ring by a short radial connector.
 */
import fourMixed from '../v11/__fixtures__/four_mixed.json';
import section6 from '../v11/__fixtures__/section6_rising_high.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import {
  FAMILY_SLOT,
  FIGMA_MAP,
  layoutOrbits,
  mapGeometry,
  orbitRadius,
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
      ringOuter: 88,
      guideRadii: [56, 72, 88, 104, 120, 136],
    });
  });

  it('scales every length with the field width', () => {
    const g = mapGeometry(345 / 2);
    expect(g.height).toBeCloseTo(226);
    expect(g.nodeSize).toBeCloseTo(50);
    expect(g.ringOuter).toBeCloseTo(44);
    expect(g.guideRadii).toHaveLength(6);
  });

  it('always draws six guide rings between YOU and the node band', () => {
    expect(FIGMA.guideRadii).toHaveLength(6);
    FIGMA.guideRadii.forEach(r => {
      expect(r).toBeGreaterThan(FIGMA.youRadius);
      expect(r).toBeLessThan(FIGMA.width / 2);
    });
  });
});

describe('orbitRadius', () => {
  const inner = 56;
  const outer = 88;

  it('puts the strongest pattern closest to YOU', () => {
    expect(orbitRadius(1, inner, outer)).toBe(inner);
    expect(orbitRadius(0, inner, outer)).toBe(outer);
    expect(orbitRadius(0.5, inner, outer)).toBe(72);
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
  it('puts a family ring at its intensity radius and its node in its slot', () => {
    const [p] = layoutOrbits(loopsOf(section6), FIGMA);
    expect(p.loop.loop_family).toBe('overwhelm');
    expect(p.ringRadius).toBeCloseTo(orbitRadius(0.75, 56, 88));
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

  it('places stronger families on rings closer to YOU', () => {
    const ps = layoutOrbits(loopsOf(sixFamilies), FIGMA);
    const ring = (f: string) =>
      ps.find(p => p.loop.loop_family === f)?.ringRadius ?? NaN;
    expect(ring('grief')).toBeLessThan(ring('agency'));
    expect(ring('grief')).toBeCloseTo(ring('overwhelm'));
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
    expect(weak.ringRadius).toBeGreaterThan(strong.ringRadius);
  });

  it('gives a family the same slot whichever other families are present', () => {
    const four = layoutOrbits(loopsOf(fourMixed), FIGMA);
    const six = layoutOrbits(loopsOf(sixFamilies), FIGMA);
    const grief4 = four.find(p => p.loop.loop_family === 'grief');
    const grief6 = six.find(p => p.loop.loop_family === 'grief');
    expect([grief4?.x, grief4?.y]).toEqual([grief6?.x, grief6?.y]);
  });

  it('keeps every node outside the family ring band and inside the field', () => {
    const all = loopsOf(sixFamilies).map(l => withIntensity(l, 0));
    const ps = layoutOrbits(all, FIGMA);
    const half = FIGMA.nodeSize / 2;
    ps.forEach(p => {
      expect(nodeDistance(p, FIGMA) - half).toBeGreaterThanOrEqual(
        FIGMA.ringOuter,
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

  it('joins each node to its own ring with a radial connector', () => {
    const ps = layoutOrbits(loopsOf(sixFamilies), FIGMA);
    ps.forEach(p => {
      const { x1, y1, x2, y2 } = p.connector;
      const start = Math.hypot(x1 - FIGMA.centreX, y1 - FIGMA.centreY);
      const end = Math.hypot(x2 - FIGMA.centreX, y2 - FIGMA.centreY);
      expect(start).toBeCloseTo(p.ringRadius);
      expect(end).toBeCloseTo(nodeDistance(p, FIGMA) - FIGMA.nodeSize / 2);
      // On the line from YOU through the node centre.
      const cross =
        (x2 - x1) * (p.y - FIGMA.centreY) - (y2 - y1) * (p.x - FIGMA.centreX);
      expect(Math.abs(cross)).toBeLessThan(0.01);
    });
  });

  it('is deterministic and scales with the field', () => {
    const loops = loopsOf(sixFamilies);
    const small = mapGeometry(329);
    expect(layoutOrbits(loops, small)).toEqual(layoutOrbits(loops, small));
    const [big] = layoutOrbits(loops, FIGMA);
    const [scaled] = layoutOrbits(loops, small);
    const k = 329 / 345;
    expect(scaled.x).toBeCloseTo(big.x * k);
    expect(scaled.ringRadius).toBeCloseTo(big.ringRadius * k);
  });
});
