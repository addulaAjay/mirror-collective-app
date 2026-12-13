// @visual-qa reflection-room-echo-map
/**
 * Echo Map field (rr-1.1) — Dev-Master 7128:2747 ("Group 142"), with the
 * handoff V1.1 §9 "Map encoding":
 *
 *  - YOU in the centre (7128:2755: 80pt disc, Brand-Subtle edge, radial glow)
 *    inside Figma's six static circles (7128:2749–2754) in Figma's FIXED
 *    colours: lavender, amber, aqua (2pt) then three grey (1pt). Always
 *    drawn; no pattern adds, moves or recolours a circle.
 *  - Each pattern attaches to one circle chosen by intensity (snap of §9's
 *    outer − intensity × (outer − inner), v11/mapLayout): strongest innermost.
 *  - One 100pt node per family in its fixed Figma slot, joined to its circle
 *    by a short connector in its trend colour (§9 "tangential label
 *    placement"). Building history stays grey and dashed on the connector and
 *    node. Nodes open the detail overlay.
 *  - One shared 10-second pulse on every node's halo; off when Reduce Motion
 *    is on (§14).
 *
 * Trend shows on the node border, halo, connector and detail overlay. A
 * circle's colour is Figma's fixed colour and does NOT encode trend (owner
 * decision, FIGMA_VS_HANDOFF.md — needs Product sign-off).
 */

import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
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

import { borderWidth, fontFamily, fontSize, palette, textShadow } from '@theme';
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import { displayLoopName, trendMapLabel } from '../copy/strings';
import {
  layoutOrbits,
  layoutSkeleton,
  mapGeometry,
  type MapGeometry,
  type OrbitPlacement,
} from '../v11/mapLayout';
import { nodeLabelFont, nodeLabelText } from '../v11/mapNodeLabel';
import type { LoopV11 } from '../v11/types';

import { mapIconBox, signatureIconXml } from './loopIcons';
import { trendColor, trendNodeBorder } from './trendColors';

/** Figma 7128:2773: node icons sit at 25% opacity behind the label. */
const ICON_OPACITY = 0.25;
/** Figma 7128:3134: loading-skeleton icons at 50% opacity. */
const SKELETON_ICON_OPACITY = 0.5;
/** Figma's six circles, inner to outer, by index into `circleRadii`. Strokes
 *  are INSIDE in Figma, so each is drawn half its width inside the radius. */
export const ECHO_MAP_CIRCLES: readonly {
  stroke: string;
  width: number;
}[] = [
  { stroke: palette.trend.lavender, width: borderWidth.thick }, // 7128:2754
  { stroke: palette.gold.dark, width: borderWidth.thick }, // 7128:2753
  { stroke: palette.trend.aqua, width: borderWidth.thick }, // 7128:2752
  { stroke: palette.navy.light, width: borderWidth.regular }, // 7128:2751
  { stroke: palette.navy.light, width: borderWidth.regular }, // 7128:2750
  { stroke: palette.navy.light, width: borderWidth.regular }, // 7128:2749
];
/** Loading skeleton (7128:3467–3472): six 1pt amber rings (#c59d5f), stroke
 *  INSIDE; connectors (7128:3476–3481) 0.5pt amber with round dot ends. */
const SKELETON_RING_COLOR = palette.gold.dark;
const SKELETON_RING_WIDTH = borderWidth.regular;
/** One full pulse every 10 seconds (§9), half in and half out. */
export const PULSE_PERIOD_MS = 10_000;
/** Halo: a faint rim of trend colour just outside the node (Figma nodes have
 *  no glow; the §9 pulse needs something to breathe, so it stays subtle). */
const HALO_MIN = 0.03;
const HALO_MAX = 0.12;
const HALO_STATIC = 0.08;
const HALO_SPREAD = 3;
/** Figma connectors 7128:2758–2763: 0.5pt lines. */
const CONNECTOR_WIDTH = borderWidth.thin;
const CONNECTOR_DASH = '2 2';
const CONNECTOR_DOT = 1.5;
/** Figma 7128:2755 drop shadow: 8pt #e5d6b0 at 80% around YOU. */
const YOU_GLOW = 8;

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
  /** Loading skeleton: amber rings instead of the coloured circles. */
  skeleton?: boolean;
}

/** The six circles, connectors and YOU — decorative, not interactive. */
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
          {/* Figma 7128:2755 drop shadow, fading out over 8pt. */}
          <RadialGradient id="rrYouHalo" cx="50%" cy="50%" r="50%">
            <Stop offset={0} stopColor={palette.gold.warm} stopOpacity={0} />
            <Stop
              offset={youRadius / (youRadius + YOU_GLOW) - 0.001}
              stopColor={palette.gold.warm}
              stopOpacity={0}
            />
            <Stop
              offset={youRadius / (youRadius + YOU_GLOW)}
              stopColor={palette.gold.warm}
              stopOpacity={0.5}
            />
            <Stop offset="1" stopColor={palette.gold.warm} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {geometry.circleRadii.map((r, i) =>
          skeleton ? (
            <Circle
              key={`circle-${i}`}
              testID="rr-map-skeleton-ring"
              cx={cx}
              cy={cy}
              r={r - SKELETON_RING_WIDTH / 2}
              stroke={SKELETON_RING_COLOR}
              strokeWidth={SKELETON_RING_WIDTH}
              fill="none"
            />
          ) : (
            <Circle
              key={`circle-${i}`}
              testID="rr-map-circle"
              cx={cx}
              cy={cy}
              r={r - ECHO_MAP_CIRCLES[i].width / 2}
              stroke={ECHO_MAP_CIRCLES[i].stroke}
              strokeWidth={ECHO_MAP_CIRCLES[i].width}
              fill="none"
            />
          ),
        )}
        {placements.map(p => {
          const colour = trendColor(p.loop.trend_state);
          const building = p.loop.trend_state === null;
          const family = p.loop.loop_family;
          return (
            <React.Fragment key={`orbit-${family}`}>
              <Line
                testID={`rr-map-connector-${family}`}
                {...p.connector}
                stroke={colour}
                strokeWidth={CONNECTOR_WIDTH}
                strokeDasharray={building ? CONNECTOR_DASH : undefined}
              />
              {/* Figma 7128:2758–2763: a small dot at each end. */}
              {[
                [p.connector.x1, p.connector.y1],
                [p.connector.x2, p.connector.y2],
              ].map(([x, y], i) => (
                <Circle
                  key={`dot-${family}-${i}`}
                  cx={x}
                  cy={y}
                  r={CONNECTOR_DOT}
                  fill={colour}
                />
              ))}
            </React.Fragment>
          );
        })}
        <Circle
          cx={cx}
          cy={cy}
          r={youRadius + YOU_GLOW}
          fill="url(#rrYouHalo)"
        />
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
  const label = nodeLabelText(loop.loop_family);
  const { fontScale } = useWindowDimensions();
  const font = nodeLabelFont(loop.loop_family, nodeSize, fontScale);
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
            borderColor: trendNodeBorder(loop.trend_state),
          },
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.icon} pointerEvents="none">
          <NodeIcon family={loop.loop_family} nodeSize={nodeSize} />
        </View>
        <Text
          // Size computed up front (v11/mapNodeLabel), never
          // adjustsFontSizeToFit: iOS ignores minimumFontScale on the new
          // architecture and fitted "Overwhelm" down to 4pt on some cold
          // launches. The computed size already includes the capped system
          // text scale, so font scaling is off here.
          style={[styles.nodeLabel, font, { width: nodeSize }]}
          numberOfLines={label.lines}
          allowFontScaling={false}
        >
          {label.text}
        </Text>
      </Pressable>
    </>
  );
};

/** Figma-sized family icon, cropped to its glyph (loopIcons.mapIconBox). */
const NodeIcon: React.FC<{
  family: LoopV11['loop_family'];
  nodeSize: number;
}> = ({ family, nodeSize }) => {
  const box = mapIconBox(family);
  const k = nodeSize / FIGMA_NODE;
  return (
    <SvgXml
      xml={signatureIconXml(family)}
      width={box.width * k}
      height={box.height * k}
      preserveAspectRatio="xMidYMid meet"
    />
  );
};

const FIGMA_NODE = 100;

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
  // Heading XS (Cormorant) 20/24 (7128:2774); size and line height come from
  // nodeLabelFont.
  nodeLabel: {
    fontFamily: fontFamily.heading,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  // Figma 7128:3134: Border/Subtle edge.
  skeletonNode: { borderColor: palette.navy.light },
  // Figma 7128:3483 / 3490 / 3492: skeleton icons at 50%.
  skeletonIcon: { opacity: SKELETON_ICON_OPACITY },
  pressed: { opacity: 0.7 },
});

// ---------------------------------------------------------------------------
// Loading skeleton — Dev-Master 7128:3134: YOU, the six amber rings and all
// six family icons at 50% in the 3134 slots (v11/mapLayout SKELETON_SLOT, not
// the populated map's), each joined to its own ring (no labels, no trend
// colour) while the snapshot loads. Decorative.
// ---------------------------------------------------------------------------

export const EchoMapSkeleton: React.FC<{ size: number }> = ({ size }) => {
  const geometry = useMemo(() => mapGeometry(size), [size]);
  const nodes = useMemo(() => layoutSkeleton(geometry), [geometry]);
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
          <React.Fragment key={`connector-${p.family}`}>
            <Line
              testID={`rr-map-skeleton-connector-${p.family}`}
              {...p.connector}
              stroke={SKELETON_RING_COLOR}
              strokeWidth={CONNECTOR_WIDTH}
            />
            {[
              [p.connector.x1, p.connector.y1],
              [p.connector.x2, p.connector.y2],
            ].map(([x, y], i) => (
              <Circle
                key={`dot-${p.family}-${i}`}
                cx={x}
                cy={y}
                r={CONNECTOR_DOT}
                fill={SKELETON_RING_COLOR}
              />
            ))}
          </React.Fragment>
        ))}
      </Svg>
      {nodes.map(p => (
        <View
          key={p.family}
          testID={`rr-map-skeleton-node-${p.family}`}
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
          <View style={styles.skeletonIcon} testID="rr-map-skeleton-icon">
            <NodeIcon family={p.family} nodeSize={n} />
          </View>
        </View>
      ))}
    </View>
  );
};
