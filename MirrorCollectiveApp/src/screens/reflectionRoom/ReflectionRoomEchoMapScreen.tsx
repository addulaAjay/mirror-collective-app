/**
 * Reflection Room — Echo Map (§5 + §12.9, Figma nodes 7128:2411 / 7128:2795 /
 * 7128:3134).
 *
 * Visualizes the cached `/echo/snapshot` as 6 loop nodes arranged around a
 * concentric-ring field with a glowing "YOU" center (baked into ECHO_MAP_SVG):
 *   - Each loop sits in a fixed Figma slot (top / right / bottom-right / …).
 *   - Tone-state drives a soft colored glow (rising=amber, softening=aqua,
 *     steady=lavender) per UI handoff §5.1.
 *   - `intensity_score` remains available on the loop payload for overlays.
 *
 * Tap a node → 5-element overlay (§12.9).
 * Tap "i"    → 2-page info overlay (§12.9 overlays 1 + 2).
 *
 * States (each matched to its Figma frame):
 *   - loading → 7128:3134 "Echo Map Loading" (title + dimmed icon-only field).
 *   - active  → 7128:2411 "Echo Map" (labeled nodes + footer + CTA).
 *   - empty   → canonical §12.9 strings, centered.
 *   - error   → 7128:2795 "Echo Map - error" (heading + body + retry).
 *
 * Reduced motion: respected via `useReflectionRoomPrefs().reduced_motion`.
 * V1 ships with no orbit animation regardless — Phase 9 may add a subtle
 * 10s pulse for the prefers-motion case.
 */

import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import {
  CONNECTING_LINES_SVG,
  ECHO_MAP_SVG,
} from '@assets/reflection-room-ech0-map-assets/ReflectionRoomEchoMapAssets';
import { ECHO_MAP_NODE_GLYPHS } from '@assets/reflection-room-glyphs/ReflectionRoomGlyphs';
import BackgroundWrapper from '@components/BackgroundWrapper';
import LogoHeader from '@components/LogoHeader';
import { getReflectionRoomClient } from '@features/reflection-room/api';
import {
  ReflectionRoomApiError,
  type LoopState,
} from '@features/reflection-room/api/types';
import InfoOverlay, {
  type InfoPage,
} from '@features/reflection-room/components/InfoOverlay';
import GlassCta from '@features/reflection-room/components/GlassCta';
import LoopOverlay from '@features/reflection-room/components/LoopOverlay';
import { ECHO_MAP, LANDING, displayLoopName } from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
import type { LoopId } from '@features/reflection-room/types/ids';
import {
  borderWidth,
  fontFamily,
  fontSize,
  lineHeight,
  palette,
  scale,
  spacing,
  textShadow,
  verticalScale,
} from '@theme';
import type { RootStackParamList } from '@types';


type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type Status = 'loading' | 'active' | 'empty' | 'error';

const { width: screenWidth } = Dimensions.get('window');

// ---------------------------------------------------------------------------
// Layout — the field is a fixed 345 × 452 canvas (Figma "Group 142"). The
// concentric-ring SVG (272 × 272, "YOU" baked in) is centered, connecting
// lines overlay the full canvas, and each loop occupies a fixed 100 × 100
// slot. We scale the whole canvas to the device width so proportions hold.
// ---------------------------------------------------------------------------

const FIELD_W = 345;
const FIELD_H = 452;
const FIELD_SCALE = Math.min((screenWidth - scale(48)) / FIELD_W, 1);

const RING_SIZE = 272; // Figma "Frame 594" — ECHO_MAP_SVG native viewBox.
const RING_LEFT = 37; // Figma "Group 141" x within the 345-wide field.
const RING_TOP = 66; // Figma "Group 141" y within the 452-tall field.

const NODE_SIZE = 100; // Figma node frame (100 × 100 / 100 × 98).

/** Loop_id → fixed top-left offset of its 100 × 100 slot in the field. */
const NODE_SLOT: Record<LoopId, { left: number; top: number }> = {
  self_silencing: { left: 12, top: 14 }, // top-left
  overwhelm: { left: 123, top: 0 }, // top-center
  pressure: { left: 243, top: 82 }, // right
  agency: { left: 245, top: 312 }, // bottom-right
  transition: { left: 117, top: 352 }, // bottom-center
  grief: { left: 0, top: 284 }, // bottom-left
};

/** Stable render order (matches Figma z-order top→bottom). */
const LOOP_RENDER_ORDER: LoopId[] = [
  'self_silencing',
  'overwhelm',
  'pressure',
  'agency',
  'transition',
  'grief',
];

// ---------------------------------------------------------------------------
// Info overlay pages (§12.9)
// ---------------------------------------------------------------------------

const INFO_PAGES: InfoPage[] = [
  {
    header: ECHO_MAP.infoOverlay1.header,
    body: ECHO_MAP.infoOverlay1.body,
    footer: ECHO_MAP.infoOverlay1.footer,
  },
  {
    header: ECHO_MAP.infoOverlay2.header,
    subhead: ECHO_MAP.infoOverlay2.subhead,
    body: ECHO_MAP.infoOverlay2.body,
    footer: ECHO_MAP.infoOverlay2.footer,
  },
];

/** Figma node glyph, absolutely placed inside its 100 × 100 circle. */
const NodeGlyph: React.FC<{ loopId: LoopId }> = ({ loopId }) => {
  const g = ECHO_MAP_NODE_GLYPHS[loopId];
  if (!g) return null;
  return (
    <View
      pointerEvents="none"
      style={[styles.glyph, { left: g.left, top: g.top, width: g.width, height: g.height }]}
    >
      <SvgXml xml={g.xml} width={g.width} height={g.height} />
    </View>
  );
};

// ---------------------------------------------------------------------------
// Field — shared ring + connecting-lines backdrop.
// ---------------------------------------------------------------------------

const RingField: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <View
    style={styles.field}
    accessibilityRole="image"
    accessibilityLabel="Echo map field with loop nodes"
  >
    <View style={styles.fieldInner}>
      <SvgXml
        xml={CONNECTING_LINES_SVG}
        width={FIELD_W}
        height={FIELD_H}
        style={styles.lines}
      />
      <SvgXml
        xml={ECHO_MAP_SVG}
        width={RING_SIZE}
        height={RING_SIZE}
        style={styles.ring}
      />
      {children}
    </View>
  </View>
);

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

const ReflectionRoomEchoMapScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  // Stable destructure — see Landing/EchoSignature for the rationale.
  const { sessionId, snapshot, setSnapshot } = useJourney();
  const [status, setStatus] = useState<Status>(
    snapshot ? 'active' : 'loading',
  );
  const [selectedLoop, setSelectedLoop] = useState<LoopState | null>(null);
  const [showInfo, setShowInfo] = useState(false);

  const fetchSnapshot = useCallback(async () => {
    if (!sessionId) {
      setStatus('error');
      return;
    }
    setStatus('loading');
    try {
      const snap = await getReflectionRoomClient().getSnapshot(sessionId);
      setSnapshot(snap);
      setStatus(snap.loops.length === 0 ? 'empty' : 'active');
    } catch (err) {
      if (
        err instanceof ReflectionRoomApiError &&
        err.code === 'NO_ACTIVE_LOOPS'
      ) {
        setStatus('empty');
      } else {
        setStatus('error');
      }
    }
  }, [sessionId, setSnapshot]);

  useFocusEffect(
    useCallback(() => {
      if (snapshot) {
        setStatus(snapshot.loops.length === 0 ? 'empty' : 'active');
        return;
      }
      void fetchSnapshot();
    }, [fetchSnapshot, snapshot]),
  );

  useEffect(() => {
    if (!snapshot && status === 'loading') {
      void fetchSnapshot();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loops = status === 'active' && snapshot ? snapshot.loops : [];
  const loopById = new Map(loops.map(l => [l.loop_id, l]));

  // -------------------------------------------------------------------------
  // Error — Figma 7128:2795. Centered heading + body + retry, no title row.
  // -------------------------------------------------------------------------
  if (status === 'error') {
    return (
      <BackgroundWrapper style={styles.bg}>
        <SafeAreaView style={styles.safe}>
          <LogoHeader />
          <View style={styles.centeredState}>
            <Text style={styles.stateHeader}>{ECHO_MAP.errorHeader}</Text>
            <Text style={styles.stateBody}>{ECHO_MAP.errorBody}</Text>
            <GlassCta
              label={LANDING.failRetry}
              style={styles.stateButton}
              onPress={() => void fetchSnapshot()}
            />
          </View>
        </SafeAreaView>
      </BackgroundWrapper>
    );
  }

  // -------------------------------------------------------------------------
  // Loading — Figma 7128:3134. Title above a dimmed, icon-only ring field.
  // -------------------------------------------------------------------------
  if (status === 'loading') {
    return (
      <BackgroundWrapper style={styles.bg}>
        <SafeAreaView style={styles.safe}>
          <LogoHeader />
          <View style={styles.loadingWrap}>
            <Text
              style={styles.loadingHeader}
              accessibilityRole="header"
              accessibilityLabel={ECHO_MAP.loadingHeader}
            >
              {ECHO_MAP.loadingHeader}
            </Text>
            <RingField>
              {LOOP_RENDER_ORDER.map(loopId => {
                const slot = NODE_SLOT[loopId];
                return (
                  <View
                    key={loopId}
                    style={[
                      styles.node,
                      styles.nodeLoading,
                      { left: slot.left, top: slot.top },
                    ]}
                  >
                    <NodeGlyph loopId={loopId} />
                  </View>
                );
              })}
            </RingField>
          </View>
        </SafeAreaView>
      </BackgroundWrapper>
    );
  }

  // -------------------------------------------------------------------------
  // Active + empty — Figma 7128:2411 (title row + field + footer + CTA).
  // -------------------------------------------------------------------------
  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <LogoHeader />
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Frame 620 (7128:2739): title row + subhead, gap 16 */}
          <View style={styles.headerBlock}>
          {/* Title row: back arrow, title, info icon */}
          <View style={styles.titleRow}>
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Back"
              hitSlop={8}
              style={styles.iconButton}
            >
              <Image
                source={require('@assets/back-arrow.png')}
                style={styles.iconImg}
                resizeMode="contain"
              />
            </Pressable>
            <Text
              style={styles.eyebrow}
              accessibilityRole="header"
              accessibilityLabel={ECHO_MAP.eyebrow}
            >
              {ECHO_MAP.eyebrow}
            </Text>
            <Pressable
              onPress={() => setShowInfo(true)}
              accessibilityRole="button"
              accessibilityLabel="About the Echo Map"
              hitSlop={8}
              style={styles.iconButton}
            >
              <Image
                source={require('@assets/rr-info-icon.png')}
                style={styles.iconImg}
                resizeMode="contain"
              />
            </Pressable>
          </View>

          <Text style={styles.subhead}>{ECHO_MAP.subhead}</Text>
          </View>

          {/* Frame 598 (7128:2746): field + footer, gap 16 */}
          <View style={styles.fieldBlock}>

          {status === 'empty' ? (
            <View style={styles.centeredState}>
              <Text style={styles.stateHeader}>{ECHO_MAP.emptyHeader}</Text>
              <Text style={styles.stateBody}>{ECHO_MAP.emptyBody}</Text>
            </View>
          ) : (
            <RingField>
              {LOOP_RENDER_ORDER.map(loopId => {
                const loop = loopById.get(loopId);
                if (!loop) return null;
                const slot = NODE_SLOT[loopId];
                return (
                  <Pressable
                    key={loopId}
                    onPress={() => setSelectedLoop(loop)}
                    accessibilityRole="button"
                    accessibilityLabel={`${loop.loop_id} ${loop.tone_state}, intensity ${loop.intensity_label}`}
                    hitSlop={4}
                    style={({ pressed }) => [
                      styles.node,
                      { left: slot.left, top: slot.top },
                      pressed && styles.pressed,
                    ]}
                  >
                    <NodeGlyph loopId={loop.loop_id} />
                    <Text
                      style={[
                        styles.nodeLabel,
                        loopId === 'self_silencing' && styles.nodeLabelTight,
                      ]}
                      numberOfLines={2}
                    >
                      {loopId === 'self_silencing'
                        ? 'Self-\nsilencing'
                        : displayLoopName(loop.loop_id)}
                    </Text>
                  </Pressable>
                );
              })}
            </RingField>
          )}

          {/* Footer fixed string — Heading XS Italic */}
          <Text style={styles.footer}>{ECHO_MAP.footer}</Text>
          </View>

          {status === 'active' && (
            <GlassCta
              label={LANDING.ctaMirrorMoment}
              onPress={() => navigation.navigate('ReflectionRoomMirrorMoment')}
            />
          )}
        </ScrollView>

        {/* Tap overlays — modal-style, last-mounted-on-top */}
        {selectedLoop && (
          <LoopOverlay
            loop={selectedLoop}
            onDismiss={() => setSelectedLoop(null)}
          />
        )}
        {showInfo && (
          <InfoOverlay
            pages={INFO_PAGES}
            onDismiss={() => setShowInfo(false)}
          />
        )}
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default ReflectionRoomEchoMapScreen;

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const ICON_BTN = scale(24);

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  // Frame 512 (7128:2738): 40 below the header (LogoHeader pads 12),
  // sections gap 24.
  scroll: {
    paddingHorizontal: scale(24),
    paddingTop: spacing.xxxl - spacing.s,
    paddingBottom: verticalScale(40),
    gap: spacing.xl,
  },
  headerBlock: {
    gap: spacing.m,
  },
  fieldBlock: {
    gap: spacing.m,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconButton: {
    width: ICON_BTN,
    height: ICON_BTN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImg: {
    width: ICON_BTN,
    height: ICON_BTN,
    tintColor: palette.gold.DEFAULT,
  },
  eyebrow: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  subhead: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  // --- Field ---------------------------------------------------------------
  field: {
    width: FIELD_W * FIELD_SCALE,
    height: FIELD_H * FIELD_SCALE,
    alignSelf: 'center',
  },
  fieldInner: {
    width: FIELD_W,
    height: FIELD_H,
    transform: [{ scale: FIELD_SCALE }],
    transformOrigin: 'top left',
  },
  lines: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  ring: {
    position: 'absolute',
    left: RING_LEFT,
    top: RING_TOP,
  },
  // Loop node (e.g. 7128:2773): 100 × 100 circle, Bg/Surface-Inverse fill,
  // 0.5px Border/Subtle, glyph at 25% behind a Heading XS white label.
  node: {
    position: 'absolute',
    width: NODE_SIZE,
    height: NODE_SIZE,
    borderRadius: NODE_SIZE / 2,
    borderWidth: borderWidth.thin,
    borderColor: palette.navy.light,
    backgroundColor: palette.surface.inverse,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeLoading: {
    opacity: 0.55,
  },
  glyph: {
    position: 'absolute',
  },
  // Heading XS (Cormorant): L 20 / XL 24, white.
  nodeLabel: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.l,
    lineHeight: fontSize.xl,
    color: palette.neutral.white,
    textAlign: 'center',
  },
  // "Self- silencing" (7128:2788): M 18, line-height 0.92.
  nodeLabelTight: {
    fontSize: fontSize.m,
    lineHeight: Math.round(fontSize.m * 0.92),
  },
  // --- Loading -------------------------------------------------------------
  loadingWrap: {
    flex: 1,
    paddingHorizontal: scale(24),
    paddingTop: verticalScale(spacing.xxl),
    gap: verticalScale(spacing.xl),
    alignItems: 'center',
  },
  loadingHeader: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    letterSpacing: 2,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  // --- Centered states (empty / error) -------------------------------------
  centeredState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: verticalScale(spacing.xl),
    paddingHorizontal: scale(24),
    minHeight: verticalScale(320),
  },
  stateHeader: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    letterSpacing: 1,
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  stateBody: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  stateButton: {
    marginTop: verticalScale(spacing.s),
  },
  // --- Footer + CTA --------------------------------------------------------
  // Heading XS Italic (Cormorant): L 20 / XL 24, paragraph-2.
  footer: {
    fontFamily: fontFamily.headingItalic,
    fontSize: fontSize.l,
    lineHeight: fontSize.xl,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  pressed: { opacity: 0.7 },
});
