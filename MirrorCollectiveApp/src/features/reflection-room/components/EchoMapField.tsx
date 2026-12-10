// @visual-qa reflection-room-echo-map
/**
 * Echo Map field (rr-1.1) — Dev-Master 7128:2747 ("Group 142"), with the
 * handoff V1.1 §9 "Map encoding":
 *
 *  - YOU in the centre (7128:2755: 80pt disc, Brand-Subtle edge, radial glow)
 *    inside Figma's six thin concentric rings (7128:2749–2754), always drawn,
 *    so the field keeps the "six circles plus YOU" look whatever the data.
 *  - One ring per active family between YOU and the nodes, radius = outer −
 *    intensity × (outer − inner) over Figma's coloured band (v11/mapLayout),
 *    stroked in its trend colour; Building history is grey and dashed so it
 *    never reads as a trend.
 *  - One 100pt node per family in its fixed Figma slot outside the rings,
 *    joined to its own ring by a short connector in the same colour (§9
 *    "tangential label placement"). Nodes open the detail overlay.
 *  - One shared 10-second pulse on every node's halo; off when Reduce Motion
 *    is on (§14).
 *
 * Colour encodes trend only (trendColor); intensity is ring distance and text.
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
  Line,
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
  textShadow,
} from '@theme';
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import { displayLoopName, trendMapLabel } from '../copy/strings';
import {
  layoutOrbits,
  mapGeometry,
  radialConnector,
  slotCentre,
  type MapGeometry,
  type OrbitPlacement,
} from '../v11/mapLayout';
import { LOOP_FAMILIES, type LoopV11 } from '../v11/types';

import { loopIconXml } from './loopIcons';
import { trendColor } from './trendColors';

/** Figma 7128:2773: node icons sit at 25% opacity behind the label. */
const ICON_OPACITY = 0.25;
/** Figma 7128:2749–2751: 1pt Border/Subtle rings. Drawn at half strength so
 *  a 2pt dashed grey Building-history ring still stands out. */
const GUIDE_COLOR = palette.navy.light;
const GUIDE_OPACITY = 0.5;
/** One full pulse every 10 seconds (§9), half in and half out. */
export const PULSE_PERIOD_MS = 10_000;
const HALO_MIN = 0.04;
const HALO_MAX = 0.22;
const HALO_STATIC = 0.12;
const HALO_SPREAD = 5;
const BUILDING_HISTORY_DASH = '4 4';
const CONNECTOR_DASH = '2 2';

export interface EchoMapFieldProps {
  loops: readonly LoopV11[];
  /** Field width in points; the height follows Figma's 345×452 frame. */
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
  const geometry = useMemo(() => mapGeometry(size), [size]);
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
      style={{ width: geometry.width, height: geometry.height }}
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
  /** Loading skeleton: gold rings, no family rings. */
  skeleton?: boolean;
}

/** Guide rings, family rings, connectors and YOU — decorative, not interactive. */
const Backdrop: React.FC<BackdropProps> = ({
  geometry,
  placements,
  skeleton = false,
}) => {
  const { width, height, centreX: cx, centreY: cy, youRadius } = geometry;
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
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
        {geometry.guideRadii.map(r => (
          <Circle
            key={`guide-${r}`}
            testID="rr-map-guide"
            cx={cx}
            cy={cy}
            r={r}
            stroke={skeleton ? palette.gold.dark : GUIDE_COLOR}
            strokeOpacity={GUIDE_OPACITY}
            strokeWidth={borderWidth.regular}
            fill="none"
          />
        ))}
        {placements.map(p => {
          const colour = trendColor(p.loop.trend_state);
          const building = p.loop.trend_state === null;
          const family = p.loop.loop_family;
          return (
            <React.Fragment key={`orbit-${family}`}>
              <Circle
                testID={`rr-map-ring-${family}`}
                cx={cx}
                cy={cy}
                r={p.ringRadius}
                stroke={colour}
                strokeWidth={borderWidth.thick}
                strokeDasharray={building ? BUILDING_HISTORY_DASH : undefined}
                fill="none"
              />
              <Line
                testID={`rr-map-connector-${family}`}
                {...p.connector}
                stroke={colour}
                strokeWidth={borderWidth.regular}
                strokeDasharray={building ? CONNECTOR_DASH : undefined}
              />
            </React.Fragment>
          );
        })}
        <Circle
          cx={cx}
          cy={cy}
          r={youRadius}
          fill="url(#rrYouGlow)"
          fillOpacity={0.7}
          stroke={palette.gold.subtle}
          strokeWidth={borderWidth.regular}
        />
      </Svg>
      <View
        style={[
          styles.youLabel,
          {
            left: cx - youRadius,
            top: cy - youRadius,
            width: youRadius * 2,
            height: youRadius * 2,
          },
        ]}
      >
        <Text
          style={styles.you}
          maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
        >
          YOU
        </Text>
      </View>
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
          // An explicit width: iOS measures adjustsFontSizeToFit on the first
          // layout pass, and an unsized label in an absolute node shrank
          // "Overwhelm" to a few points on a cold launch.
          style={[styles.nodeLabel, { width: nodeSize }]}
          numberOfLines={label.lines}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          // Fixed-size graphic label: the node's accessibility label carries
          // the full name, so cap growth (the app-wide cap is a no-op on
          // React 19) to keep "Overwhelm" inside a 95pt SE node at AX5.
          maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
        >
          {label.text}
        </Text>
      </Pressable>
    </>
  );
};

const styles = StyleSheet.create({
  youLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  // Figma 7128:2773: 100pt, 0.5 border, round. Opaque navy so the halo
  // reads as a ring of light around the node, not a tint inside it.
  node: {
    position: 'absolute',
    backgroundColor: palette.navy.screen,
    borderWidth: borderWidth.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: ICON_OPACITY,
  },
  // Heading XS (Cormorant) 20/24 (7128:2774), shrinking to fit on narrow
  // screens rather than breaking a word.
  nodeLabel: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.l,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  // Figma 7128:3134: Border/Subtle edge, icon at full strength.
  skeletonNode: { borderColor: palette.navy.light },
  pressed: { opacity: 0.7 },
});

// ---------------------------------------------------------------------------
// Loading skeleton — Dev-Master 7128:3134: YOU, the six gold rings and all six
// family icons in their slots (no labels, no trend colour) while the
// snapshot loads. Decorative.
// ---------------------------------------------------------------------------

export const EchoMapSkeleton: React.FC<{ size: number }> = ({ size }) => {
  const geometry = useMemo(() => mapGeometry(size), [size]);
  const nodes = useMemo(
    () =>
      LOOP_FAMILIES.map(f => {
        const { x, y } = slotCentre(f, geometry);
        return {
          family: f,
          x,
          y,
          connector: radialConnector(x, y, geometry.ringOuter, geometry),
        };
      }),
    [geometry],
  );
  const n = geometry.nodeSize;
  return (
    <View
      style={{ width: geometry.width, height: geometry.height }}
      testID="rr-map-skeleton"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Backdrop geometry={geometry} placements={[]} skeleton />
      <Svg
        width={geometry.width}
        height={geometry.height}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        {nodes.map(p => (
          <Line
            key={`connector-${p.family}`}
            {...p.connector}
            stroke={palette.gold.dark}
            strokeWidth={borderWidth.thin}
          />
        ))}
      </Svg>
      {nodes.map(p => (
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
