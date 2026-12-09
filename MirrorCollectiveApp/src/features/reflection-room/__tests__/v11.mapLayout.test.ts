/**
 * Echo Map layout (handoff V1.1 §9 "Map encoding"):
 *   radius = outer − intensity × (outer − inner); stable angle per family;
 *   collisions resolved by moving angles, never by changing the radius.
 */
import fourMixed from '../v11/__fixtures__/four_mixed.json';
import section6 from '../v11/__fixtures__/section6_rising_high.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import {
  FAMILY_HOME_ANGLE,
  layoutOrbits,
  orbitBounds,
  orbitRadius,
  type MapGeometry,
  type OrbitPlacement,
} from '../v11/mapLayout';
import { parseSnapshot } from '../v11/parseSnapshot';
import { LOOP_FAMILIES, type LoopV11 } from '../v11/types';

const GEOMETRY: MapGeometry = {
  size: 345,
  nodeSize: 76,
  youRadius: 40,
  gap: 8,
};

function loopsOf(raw: unknown): LoopV11[] {
  return parseSnapshot(raw).loops;
}

function distance(a: OrbitPlacement, b: OrbitPlacement): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function minPairDistance(ps: readonly OrbitPlacement[]): number {
  let min = Infinity;
  ps.forEach((a, i) =>
    ps.slice(i + 1).forEach(b => {
      min = Math.min(min, distance(a, b));
    }),
  );
  return min;
}

function withIntensity(loop: LoopV11, intensity_score: number): LoopV11 {
  return { ...loop, intensity_score };
}

describe('orbitBounds', () => {
  it('keeps the inner orbit clear of YOU and the outer orbit inside the field', () => {
    const { inner, outer } = orbitBounds(GEOMETRY);
    expect(inner).toBe(40 + 38 + 8);
    expect(outer).toBeCloseTo(345 / 2 - 38);
    expect(outer).toBeGreaterThan(inner);
  });

  it('never returns an outer radius below the inner one on a tiny field', () => {
    const { inner, outer } = orbitBounds({ ...GEOMETRY, size: 150 });
    expect(outer).toBe(inner);
  });
});

describe('orbitRadius', () => {
  const inner = 86;
  const outer = 134;

  it('puts the strongest pattern closest to YOU', () => {
    expect(orbitRadius(1, inner, outer)).toBe(inner);
    expect(orbitRadius(0, inner, outer)).toBe(outer);
    expect(orbitRadius(0.5, inner, outer)).toBe(110);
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

describe('FAMILY_HOME_ANGLE', () => {
  it('gives every family its own slot, 60° apart', () => {
    const angles = LOOP_FAMILIES.map(f => FAMILY_HOME_ANGLE[f]);
    expect(new Set(angles).size).toBe(6);
    const sorted = [...angles].sort((a, b) => a - b);
    sorted.forEach((a, i) => {
      if (i > 0) expect(a - sorted[i - 1]).toBe(60);
    });
  });
});

describe('layoutOrbits', () => {
  it('places one family at its home angle on its intensity orbit', () => {
    const [p] = layoutOrbits(loopsOf(section6), GEOMETRY);
    const { inner, outer } = orbitBounds(GEOMETRY);
    expect(p.loop.loop_family).toBe('overwhelm');
    expect(p.angleDeg).toBe(FAMILY_HOME_ANGLE.overwhelm);
    expect(p.radius).toBeCloseTo(orbitRadius(0.75, inner, outer));
    // Centre of the node, measured from the field's top-left.
    const c = GEOMETRY.size / 2;
    expect(p.x).toBeCloseTo(c);
    expect(p.y).toBeCloseTo(c - p.radius);
  });

  it('keeps the backend order and one placement per loop', () => {
    const loops = loopsOf(sixFamilies);
    const ps = layoutOrbits(loops, GEOMETRY);
    expect(ps.map(p => p.loop.loop_family)).toEqual(
      loops.map(l => l.loop_family),
    );
  });

  it('uses the home angles for six families when nothing collides', () => {
    const ps = layoutOrbits(loopsOf(sixFamilies), GEOMETRY);
    ps.forEach(p =>
      expect(p.angleDeg).toBeCloseTo(FAMILY_HOME_ANGLE[p.loop.loop_family]),
    );
    expect(minPairDistance(ps)).toBeGreaterThanOrEqual(
      GEOMETRY.nodeSize + GEOMETRY.gap - 0.001,
    );
  });

  it('gives a family the same angle whichever other families are present', () => {
    const four = layoutOrbits(loopsOf(fourMixed), GEOMETRY);
    const six = layoutOrbits(loopsOf(sixFamilies), GEOMETRY);
    const grief4 = four.find(p => p.loop.loop_family === 'grief');
    const grief6 = six.find(p => p.loop.loop_family === 'grief');
    expect(grief4?.angleDeg).toBeCloseTo(grief6?.angleDeg ?? NaN);
  });

  it('keeps every node inside the field', () => {
    const ps = layoutOrbits(loopsOf(sixFamilies), GEOMETRY);
    const half = GEOMETRY.nodeSize / 2;
    ps.forEach(p => {
      expect(p.x - half).toBeGreaterThanOrEqual(-0.001);
      expect(p.y - half).toBeGreaterThanOrEqual(-0.001);
      expect(p.x + half).toBeLessThanOrEqual(GEOMETRY.size + 0.001);
      expect(p.y + half).toBeLessThanOrEqual(GEOMETRY.size + 0.001);
    });
  });

  describe('collision handling', () => {
    // A small field squeezes six strong families onto one tight orbit.
    const SMALL: MapGeometry = {
      size: 300,
      nodeSize: 60,
      youRadius: 20,
      gap: 4,
    };
    const crowded = loopsOf(sixFamilies)
      .slice(0, 3)
      .map(l => withIntensity(l, 1));

    it('moves angles apart until nodes no longer overlap', () => {
      // grief (150°), overwhelm (−90°), pressure (−30°) all at intensity 1;
      // at the inner radius overwhelm and pressure overlap at 60°.
      const { inner } = orbitBounds(SMALL);
      const chord = 2 * inner * Math.sin(Math.PI / 6);
      expect(chord).toBeLessThan(SMALL.nodeSize + SMALL.gap);

      const ps = layoutOrbits(crowded, SMALL);
      expect(minPairDistance(ps)).toBeGreaterThanOrEqual(
        SMALL.nodeSize + SMALL.gap - 0.01,
      );
    });

    it('never changes the radius to resolve a collision', () => {
      const { inner } = orbitBounds(SMALL);
      layoutOrbits(crowded, SMALL).forEach(p =>
        expect(p.radius).toBeCloseTo(inner),
      );
    });

    it('keeps the families in their angular order', () => {
      const ps = layoutOrbits(crowded, SMALL);
      const angle = (f: string) =>
        ps.find(p => p.loop.loop_family === f)?.angleDeg ?? NaN;
      expect(angle('overwhelm')).toBeLessThan(angle('pressure'));
    });

    it('is deterministic', () => {
      expect(layoutOrbits(crowded, SMALL)).toEqual(
        layoutOrbits(crowded, SMALL),
      );
    });

    it('never returns overlapping nodes when relaxing does not settle', () => {
      // With no relaxation passes the home angles still overlap; the
      // fallback must solve the orbit, not return the unsettled angles.
      const ps = layoutOrbits(crowded, SMALL, 0);
      expect(minPairDistance(ps)).toBeGreaterThanOrEqual(
        SMALL.nodeSize + SMALL.gap - 0.01,
      );
      const { inner } = orbitBounds(SMALL);
      ps.forEach(p => expect(p.radius).toBeCloseTo(inner));
      const angle = (f: string) =>
        ps.find(p => p.loop.loop_family === f)?.angleDeg ?? NaN;
      expect(angle('overwhelm')).toBeLessThan(angle('pressure'));
    });

    it('spreads families evenly when the orbit cannot fit them all', () => {
      const tiny: MapGeometry = {
        size: 200,
        nodeSize: 60,
        youRadius: 20,
        gap: 4,
      };
      const all = loopsOf(sixFamilies).map(l => withIntensity(l, 1));
      const ps = layoutOrbits(all, tiny);
      const sorted = ps.map(p => p.angleDeg).sort((a, b) => a - b);
      sorted.forEach((a, i) => {
        if (i > 0) expect(a - sorted[i - 1]).toBeCloseTo(60);
      });
      const { inner } = orbitBounds(tiny);
      ps.forEach(p => expect(p.radius).toBeCloseTo(inner));
    });
  });

  describe('on the app geometry (345pt field, 80pt nodes)', () => {
    // EchoMapField.geometryFor(345): node 80, YOU radius 40, gap spacing.xs.
    const APP: MapGeometry = { size: 345, nodeSize: 80, youRadius: 40, gap: 8 };
    const clearance = APP.nodeSize + APP.gap;
    const all = loopsOf(sixFamilies);

    it('fits six intensity-1.0 families on the inner orbit without overlap', () => {
      const ps = layoutOrbits(
        all.map(l => withIntensity(l, 1)),
        APP,
      );
      expect(minPairDistance(ps)).toBeGreaterThanOrEqual(clearance - 0.01);
    });

    it('never overlaps for any mix of strong intensities', () => {
      const levels = [0.7, 0.85, 1];
      for (let code = 0; code < levels.length ** all.length; code++) {
        let rest = code;
        const loops = all.map(l => {
          const level = levels[rest % levels.length];
          rest = Math.floor(rest / levels.length);
          return withIntensity(l, level);
        });
        const ps = layoutOrbits(loops, APP);
        expect(minPairDistance(ps)).toBeGreaterThanOrEqual(clearance - 0.01);
      }
    });
  });
});
