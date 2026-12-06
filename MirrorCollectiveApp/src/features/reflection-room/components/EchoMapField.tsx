// @visual-qa reflection-room-echo-map
/**
 * Echo Map field (rr-1.1) — Dev-Master 7128:2747 ("Group 142"), re-laid out
 * for handoff V1.1 §9 "Map encoding":
 *
 *  - YOU in the centre (7128:2755: 80pt disc, Brand-Subtle edge, radial glow).
 *  - Faint dotted guide rings at the Low/Medium (0.40) and Medium/High (0.70)
 *    intensity bands and at the outer bound, so distance can be read. They
 *    use a darker, dotted stroke so they never look like a dashed grey
 *    Building-history orbit.
 *  - One orbit per active family at radius = outer − intensity × (outer −
 *    inner) (see v11/mapLayout), stroked in its trend colour; Building history
 *    is neutral grey and dashed so it never reads as a trend.
 *  - One node per family on its orbit at its stable home angle, collisions
 *    resolved by angle only. Nodes are buttons that open the detail overlay.
 *  - One shared 10-second pulse on every node's halo; off when Reduce Motion
 *    is on (§14).
 *
 * Colour encodes trend only (trendColor); intensity is distance and text.
 */

import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  RadialGradient,
  Stop,
  SvgXml,
} from 'react-native-svg';

import {
  borderWidth,
  fontFamily,
  fontSize,
  lineHeight,
  palette,
  spacing,
  textShadow,
} from '@theme';

import { displayLoopName, trendMapLabel } from '../copy/strings';
import {
  FAMILY_HOME_ANGLE,
  layoutOrbits,
  orbitBounds,
  orbitRadius,
  type MapGeometry,
  type OrbitPlacement,
} from '../v11/mapLayout';
import { LOOP_FAMILIES, type LoopV11 } from '../v11/types';

import { loopIconXml } from './loopIcons';
import { trendColor } from './trendColors';

/** Dev-Master field width; every length below scales from it. */
const FIGMA_FIELD = 345;
const FIGMA_NODE = 80;
const FIGMA_YOU_RADIUS = 40;
/** Figma 7128:2773: node icons sit at 25% opacity behind the label. */
const ICON_OPACITY = 0.25;
/** Display band edges (handoff §5): Low < 0.40 ≤ Medium < 0.70 ≤ High. */
const BAND_EDGES = [0.4, 0.7] as const;
/** Guide rings: Inverse-Paragraph-1 navy, dotted, faint — distinct from the
 *  Building-history grey (navy.light, dashed). */
const GUIDE_COLOR = palette.navy.medium;
const GUIDE_OPACITY = 0.3;
const GUIDE_DASH = '1 5';
/** One full pulse every 10 seconds (§9), half in and half out. */
export const PULSE_PERIOD_MS = 10_000;
const HALO_MIN = 0.04;
const HALO_MAX = 0.22;
const HALO_STATIC = 0.12;
const HALO_SPREAD = 5;
const BUILDING_HISTORY_DASH = '4 4';
const SKELETON_OPACITY = 0.7;

export interface EchoMapFieldProps {
  loops: readonly LoopV11[];
  /** Field side in points (square). */
  size: number;
  reduceMotion: boolean;
  onSelect: (loop: LoopV11) => void;
}

/** "Grief, Softening, high intensity" — §14 text for each orbit. */
export function orbitLabel(loop: LoopV11): string {
  return `${displayLoopName(loop.loop_family)}, ${trendMapLabel(
    loop.trend_state,
  )}, ${loop.intensity_label} intensity`;
}

/**
 * Node text: one line per word, so a name never breaks mid-word; a hyphenated
 * name wraps after its hyphen (Figma 7128:2788 "Self- silencing").
 */
function nodeLabel(loop: LoopV11): { text: string; lines: number } {
  const name = displayLoopName(loop.loop_family);
  const text = name.replace('-', '-\n');
  return { text, lines: text.split('\n').length };
}

function geometryFor(size: number): MapGeometry {
  const k = size / FIGMA_FIELD;
  return {
    size,
    nodeSize: FIGMA_NODE * k,
    youRadius: FIGMA_YOU_RADIUS * k,
    gap: spacing.xs,
  };
}

/** One shared looping value 0→1→0 over 10s; null while motion is reduced. */
function usePulse(reduceMotion: boolean): Animated.Value | null {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) {
      value.setValue(0);
      return undefined;
    }
    const half = PULSE_PERIOD_MS / 2;
    const ease = Easing.inOut(Easing.sin);
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(value, {
          toValue: 1,
          duration: half,
          easing: ease,
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration: half,
          easing: ease,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [reduceMotion, value]);
  return reduceMotion ? null : value;
}

const EchoMapField: React.FC<EchoMapFieldProps> = ({
  loops,
  size,
  reduceMotion,
  onSelect,
}) => {
  const geometry = useMemo(() => geometryFor(size), [size]);
  const placements = useMemo(
    () => layoutOrbits(loops, geometry),
    [loops, geometry],
  );
  const pulse = usePulse(reduceMotion);
  const haloOpacity = pulse
    ? pulse.interpolate({
        inputRange: [0, 1],
        outputRange: [HALO_MIN, HALO_MAX],
      })
    : HALO_STATIC;

  return (
    <View
      style={{ width: size, height: size }}
      testID="rr-map-field"
      accessibilityLabel={`Echo map with ${loops.length} ${
        loops.length === 1 ? 'pattern' : 'patterns'
      } around you`}
    >
      <Backdrop geometry={geometry} placements={placements} />
      {placements.map(p => (
        <OrbitNode
          key={p.loop.loop_family}
          placement={p}
          nodeSize={geometry.nodeSize}
          haloOpacity={haloOpacity}
          onPress={() => onSelect(p.loop)}
        />
      ))}
    </View>
  );
};

export default EchoMapField;

// ---------------------------------------------------------------------------

interface BackdropProps {
  geometry: MapGeometry;
  placements: readonly OrbitPlacement[];
}

/** Guide rings, the family orbits and YOU — drawn once, not interactive. */
const Backdrop: React.FC<BackdropProps> = ({ geometry, placements }) => {
  const { size, youRadius } = geometry;
  const c = size / 2;
  const { inner, outer } = orbitBounds(geometry);
  const guides = [outer, ...BAND_EDGES.map(e => orbitRadius(e, inner, outer))];
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.centre]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          {/* Figma 7128:2755 radial fill, at 70%. */}
          <RadialGradient id="rrYouGlow" cx="50%" cy="50%" r="50%">
            <Stop
              offset="0.25"
              stopColor={palette.gold.subtlest}
              stopOpacity={0.05}
            />
            <Stop
              offset="0.625"
              stopColor={palette.gold.warm}
              stopOpacity={0.275}
            />
            <Stop
              offset="1"
              stopColor={palette.gold.active}
              stopOpacity={0.5}
            />
          </RadialGradient>
        </Defs>
        {guides.map(r => (
          <Circle
            key={`guide-${r}`}
            cx={c}
            cy={c}
            r={r}
            stroke={GUIDE_COLOR}
            strokeOpacity={GUIDE_OPACITY}
            strokeWidth={borderWidth.regular}
            strokeDasharray={GUIDE_DASH}
            strokeLinecap="round"
            fill="none"
          />
        ))}
        {placements.map(p => (
          <Circle
            key={`orbit-${p.loop.loop_family}`}
            cx={c}
            cy={c}
            r={p.radius}
            stroke={trendColor(p.loop.trend_state)}
            strokeWidth={borderWidth.thick}
            strokeDasharray={
              p.loop.trend_state === null ? BUILDING_HISTORY_DASH : undefined
            }
            fill="none"
          />
        ))}
        <Circle
          cx={c}
          cy={c}
          r={youRadius}
          fill="url(#rrYouGlow)"
          fillOpacity={0.7}
          stroke={palette.gold.subtle}
          strokeWidth={borderWidth.regular}
        />
      </Svg>
      <Text style={styles.you}>YOU</Text>
    </View>
  );
};

interface OrbitNodeProps {
  placement: OrbitPlacement;
  nodeSize: number;
  haloOpacity: Animated.AnimatedInterpolation<number> | number;
  onPress: () => void;
}

const OrbitNode: React.FC<OrbitNodeProps> = ({
  placement,
  nodeSize,
  haloOpacity,
  onPress,
}) => {
  const { loop, x, y } = placement;
  const colour = trendColor(loop.trend_state);
  const label = nodeLabel(loop);
  const halo = nodeSize + HALO_SPREAD * 2;
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.halo,
          {
            left: x - halo / 2,
            top: y - halo / 2,
            width: halo,
            height: halo,
            borderRadius: halo / 2,
            backgroundColor: colour,
            opacity: haloOpacity,
          },
        ]}
      />
      <Pressable
        testID="rr-map-orbit"
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={orbitLabel(loop)}
        accessibilityHint="Opens details"
        style={({ pressed }) => [
          styles.node,
          {
            left: x - nodeSize / 2,
            top: y - nodeSize / 2,
            width: nodeSize,
            height: nodeSize,
            borderRadius: nodeSize / 2,
            borderColor: colour,
          },
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.icon} pointerEvents="none">
          <SvgXml
            xml={loopIconXml(loop.loop_family)}
            width={nodeSize * 0.6}
            height={nodeSize * 0.6}
          />
        </View>
        <Text
          style={styles.nodeLabel}
          numberOfLines={label.lines}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {label.text}
        </Text>
      </Pressable>
    </>
  );
};

const styles = StyleSheet.create({
  centre: { alignItems: 'center', justifyContent: 'center' },
  // Heading S (Cormorant) 24/28.
  you: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: fontSize['2xl'],
    color: palette.gold.subtlest,
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  halo: { position: 'absolute' },
  // Figma 7128:2773: Bg/Surface-Inverse, 0.5 border, round.
  node: {
    position: 'absolute',
    backgroundColor: palette.navy.screen,
    borderWidth: borderWidth.thin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxs,
  },
  icon: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: ICON_OPACITY,
  },
  // Heading XS (Cormorant) 20/24 in Figma's 100pt node; 18/20 at 80pt,
  // shrinking to fit (Overwhelm) rather than breaking a word.
  nodeLabel: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.m,
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  skeletonNode: {
    borderColor: palette.navy.light,
    opacity: SKELETON_OPACITY,
  },
  pressed: { opacity: 0.7 },
});

// ---------------------------------------------------------------------------
// Loading skeleton — Dev-Master 7128:3134: YOU, the rings and all six family
// icons (no labels, no trend colour) while the snapshot loads. Decorative.
// ---------------------------------------------------------------------------

const SKELETON_INTENSITY = 0.5;

export const EchoMapSkeleton: React.FC<{ size: number }> = ({ size }) => {
  const geometry = useMemo(() => geometryFor(size), [size]);
  const placements = useMemo(() => {
    const { inner, outer } = orbitBounds(geometry);
    const r = orbitRadius(SKELETON_INTENSITY, inner, outer);
    const c = size / 2;
    return LOOP_FAMILIES.map(f => {
      const rad = (FAMILY_HOME_ANGLE[f] * Math.PI) / 180;
      return { family: f, x: c + r * Math.cos(rad), y: c + r * Math.sin(rad) };
    });
  }, [geometry, size]);
  const n = geometry.nodeSize;
  return (
    <View
      style={{ width: size, height: size }}
      testID="rr-map-skeleton"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Backdrop geometry={geometry} placements={[]} />
      {placements.map(p => (
        <View
          key={p.family}
          style={[
            styles.node,
            styles.skeletonNode,
            {
              left: p.x - n / 2,
              top: p.y - n / 2,
              width: n,
              height: n,
              borderRadius: n / 2,
            },
          ]}
        >
          <SvgXml
            xml={loopIconXml(p.family)}
            width={n * 0.6}
            height={n * 0.6}
          />
        </View>
      ))}
    </View>
  );
};
