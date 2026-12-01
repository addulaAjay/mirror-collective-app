/**
 * Reflection Room — Mirror Moment (§6 + §12.10, Figma node 4654-3335).
 *
 * Renders 3 dynamically-generated buttons from the top-3 loops of the
 * cached `/echo/snapshot`. Each button label comes from the
 * (loop, tone) → label matrix (`labelFor`) per UI handoff §6.2.
 * **Hard rule: no hardcoded button labels anywhere.**
 *
 * Tap a button → navigate to the Practice Overlay screen (Phase 5)
 * with `surface = "mirror_moment"`, `selected_loop = loop.loop_id`,
 * and the loop's current `tone_state`.
 *
 * Info icon opens the reusable InfoOverlay with §12.10 overlays 1–3.
 *
 * States: loading | active | empty | error.
 */

import { getReflectionRoomClient } from '@features/reflection-room/api';
import { firePracticeExpand } from '@features/reflection-room/api/telemetry';
import {
  ReflectionRoomApiError,
  type LoopState,
} from '@features/reflection-room/api/types';
import InfoOverlay, {
  type InfoPage,
} from '@features/reflection-room/components/InfoOverlay';
import { MIRROR_MOMENT } from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
import { labelFor } from '@features/reflection-room/utils/labelFor';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  fontFamily,
  fontSize,
  glassGradient,
  lineHeight,
  palette,
  radius,
  spacing,
  textShadow,
} from '@theme';
import type { RootStackParamList } from '@types';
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
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import {
  MIRROR_MOMENT_DOT_SVG,
  MIRROR_MOMENT_WAVE_SVG,
} from '@assets/reflection-room-glyphs/ReflectionRoomGlyphs';
import BackgroundWrapper from '@components/BackgroundWrapper';
import GlassCta from '@features/reflection-room/components/GlassCta';
import LogoHeader from '@components/LogoHeader';


type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type Status = 'loading' | 'active' | 'empty' | 'error';

const { width: screenWidth } = Dimensions.get('window');

// Figma choice-button width (node 7128:8147 — 240px content column).
const CHOICE_WIDTH = 240;
// Figma divider width (node 7128:8151 — 227px line).
const DIVIDER_WIDTH = 227;

// Wave (7128:8143) spans the 345 content column at 345 × 160.86.
const WAVE_W = Math.min(345, screenWidth - 48);
const WAVE_H = (WAVE_W * 160.86) / 345;
// Marker (7128:8144) centre relative to the wave box (172.5, 134.5).
const DOT_CX = 172.5 / 345;
const DOT_CY = 134.5 / 160.86;
const DOT_SIZE = 15;

// Circled-i info glyph (Figma node 7869:4467 — gold outline circle + "i").
// Self-contained SVG so it scales crisply and tints via the gold token.
const INFO_ICON_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<circle cx="12" cy="12" r="10.5" stroke="${palette.gold.DEFAULT}" stroke-width="1"/>
<circle cx="12" cy="7.6" r="1.1" fill="${palette.gold.DEFAULT}"/>
<rect x="11" y="10.4" width="2" height="7" rx="1" fill="${palette.gold.DEFAULT}"/>
</svg>`;

// Loading sparkle row (Figma node 7128:9534 — four small gold glyphs).
// Rendered as a self-contained SVG to avoid raster/hash-named assets.
const LOADING_SPARKLES_SVG = `<svg width="90" height="12" viewBox="0 0 90 12" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M6 0 L7.3 4.7 L12 6 L7.3 7.3 L6 12 L4.7 7.3 L0 6 L4.7 4.7 Z" fill="${palette.gold.DEFAULT}" opacity="0.9"/>
<path d="M32 1 L33 5 L37 6 L33 7 L32 11 L31 7 L27 6 L31 5 Z" fill="${palette.gold.warm}" opacity="0.8"/>
<path d="M58 1 L59 5 L63 6 L59 7 L58 11 L57 7 L53 6 L57 5 Z" fill="${palette.gold.warm}" opacity="0.8"/>
<path d="M84 0 L85.3 4.7 L90 6 L85.3 7.3 L84 12 L82.7 7.3 L78 6 L82.7 4.7 Z" fill="${palette.gold.DEFAULT}" opacity="0.9"/>
</svg>`;

// §12.10 info overlay pages.
const INFO_PAGES: InfoPage[] = [
  {
    header: MIRROR_MOMENT.infoOverlay1.header,
    body: MIRROR_MOMENT.infoOverlay1.body,
  },
  {
    header: MIRROR_MOMENT.infoOverlay2.header,
    body: MIRROR_MOMENT.infoOverlay2.body,
  },
  {
    header: MIRROR_MOMENT.infoOverlay3.header,
    body: MIRROR_MOMENT.infoOverlay3.body,
  },
];

const ReflectionRoomMirrorMomentScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  // Stable destructure — see Landing/EchoSignature for the rationale.
  const { sessionId, snapshot, setSnapshot } = useJourney();
  const [status, setStatus] = useState<Status>(
    snapshot ? 'active' : 'loading',
  );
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

  const onButtonTap = (loop: LoopState) => {
    firePracticeExpand(loop.loop_id, 'mirror_moment');
    navigation.navigate('ReflectionRoomPracticeOverlay', {
      loopId: loop.loop_id,
      toneState: loop.tone_state,
      surface: 'mirror_moment',
    });
  };

  const top3 = (snapshot?.loops ?? []).slice(0, 3);

  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <LogoHeader />
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Title row — back arrow + centered heading (Figma 7128:8137) */}
          <View style={styles.titleRow}>
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel={MIRROR_MOMENT.backNav}
              hitSlop={8}
              style={styles.iconButton}
            >
              <Image
                source={require('@assets/back-arrow.png')}
                style={styles.backIcon}
                resizeMode="contain"
              />
            </Pressable>
            <Text
              style={styles.eyebrow}
              accessibilityRole="header"
              accessibilityLabel={MIRROR_MOMENT.eyebrow}
            >
              {MIRROR_MOMENT.eyebrow}
            </Text>
            <View style={styles.iconButton} />
          </View>

          {status === 'active' && top3.length > 0 && (
            <>
              {/* Frame 610 (7128:8140): info row + wave, gap 2 */}
              <View style={styles.waveBlock}>
                <View style={styles.infoRow}>
                  <Pressable
                    onPress={() => setShowInfo(true)}
                    accessibilityRole="button"
                    accessibilityLabel="About Mirror Moment"
                    hitSlop={8}
                    style={styles.iconButton}
                  >
                    <SvgXml xml={INFO_ICON_SVG} width={24} height={24} />
                  </Pressable>
                </View>

                {/* 7128:8143 gradient wave + 7128:8144 glowing marker */}
                <View
                  style={[styles.wave, { width: WAVE_W, height: WAVE_H }]}
                  accessibilityElementsHidden
                >
                  <SvgXml
                    xml={MIRROR_MOMENT_WAVE_SVG}
                    width={WAVE_W}
                    height={WAVE_H}
                  />
                  <View
                    style={[
                      styles.dot,
                      {
                        left: WAVE_W * DOT_CX - DOT_SIZE / 2,
                        top: WAVE_H * DOT_CY - DOT_SIZE / 2,
                      },
                    ]}
                  >
                    <SvgXml
                      xml={MIRROR_MOMENT_DOT_SVG}
                      width={DOT_SIZE}
                      height={DOT_SIZE}
                    />
                  </View>
                </View>
              </View>

              <Text style={styles.subhead}>{MIRROR_MOMENT.subhead}</Text>

              {/* Frame 519 (7128:8146): choices · divider · CONTINUE, gap 16 */}
              <View style={styles.actions}>
              <View style={styles.choices}>
                {top3.map(loop => {
                  const label = labelFor(loop.loop_id, loop.tone_state);
                  return (
                    <Pressable
                      key={loop.loop_id}
                      onPress={() => onButtonTap(loop)}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      style={({ pressed }) => [
                        styles.choiceShadow,
                        pressed && styles.pressed,
                      ]}
                    >
                      <LinearGradient
                        colors={[
                          glassGradient.echoPrimary.start,
                          glassGradient.echoPrimary.end,
                        ]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 0, y: 1 }}
                        style={styles.choiceButton}
                      >
                        <Text style={styles.ctaText}>{label}</Text>
                      </LinearGradient>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.divider} />

              {/* Component 5 (7128:8152) — CONTINUE */}
              <GlassCta
                label="CONTINUE"
                accessibilityLabel="Continue to Reflection Room"
                glow="selected"
                onPress={() => navigation.navigate('ReflectionRoomCore')}
              />
              </View>
            </>
          )}

          {status === 'loading' && (
            <View style={styles.centeredState}>
              <Text style={styles.stateHeader}>
                {MIRROR_MOMENT.loadingHeader}
              </Text>
              <View style={styles.sparkleRow} accessibilityElementsHidden>
                <SvgXml xml={LOADING_SPARKLES_SVG} width={90} height={12} />
              </View>
              <Text style={styles.stateBody}>{MIRROR_MOMENT.loadingBody}</Text>
            </View>
          )}

          {status === 'error' && (
            <View style={styles.centeredState}>
              <Text style={styles.stateHeader}>
                {MIRROR_MOMENT.errorHeader}
              </Text>
              <Text style={styles.stateBody}>{MIRROR_MOMENT.errorBody}</Text>
              <GlassCta
                label="TRY AGAIN"
                accessibilityLabel="Try again"
                onPress={() => void fetchSnapshot()}
              />
            </View>
          )}

          {status === 'empty' && (
            <View style={styles.centeredState}>
              <Text style={styles.stateBody}>{MIRROR_MOMENT.emptyBody}</Text>
            </View>
          )}
        </ScrollView>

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

export default ReflectionRoomMirrorMomentScreen;

const ICON_BUTTON_SIZE = 24;

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  // Frame 512 (7128:8135): 40 below the header (LogoHeader pads 12),
  // sections gap 34.
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl - spacing.s,
    paddingBottom: spacing.xxxl,
    gap: 34,
    flexGrow: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconButton: {
    width: ICON_BUTTON_SIZE,
    height: ICON_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: { width: 24, height: 24, tintColor: palette.gold.DEFAULT },
  eyebrow: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    flex: 1,
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  waveBlock: {
    gap: 2,
    alignItems: 'center',
  },
  // Frame 609 (7128:8141): info icon right-aligned above the wave.
  infoRow: {
    alignSelf: 'stretch',
    alignItems: 'flex-end',
  },
  wave: {
    position: 'relative',
  },
  // Figma drop shadow: #C59D5F, blur 17, spread 9.
  dot: {
    position: 'absolute',
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    shadowColor: palette.gold.dark,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 17,
    elevation: 12,
  },
  subhead: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
    paddingHorizontal: spacing.s,
  },
  // Frame 611 (7128:8147): 240w, gap 16, 12 bottom padding; the divider and
  // CONTINUE follow at 16 apart (Frame 519 gap).
  choices: {
    width: CHOICE_WIDTH,
    alignSelf: 'center',
    gap: spacing.m,
    paddingBottom: spacing.s,
  },
  actions: {
    gap: spacing.m,
  },
  // Wrapper carries the gold glow drop-shadow (Figma "Text Button Selected"
  // — #F2E2B140, radius 16). Gradient fill lives on the inner LinearGradient.
  choiceShadow: {
    borderRadius: radius.m,
    shadowColor: palette.gold.DEFAULT,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  choiceButton: {
    width: '100%',
    paddingVertical: spacing.s,
    paddingHorizontal: spacing.m,
    borderRadius: radius.m,
    borderWidth: 0.5,
    borderColor: palette.navy.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Heading S (Cormorant): XL 24 / 2XL 28, paragraph-1.
  ctaText: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: fontSize['2xl'],
    color: palette.gold.DEFAULT,
    textAlign: 'center',
  },
  divider: {
    width: DIVIDER_WIDTH,
    height: 0.5,
    alignSelf: 'center',
    backgroundColor: palette.neutral.white,
  },
  centeredState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxxl,
    paddingHorizontal: spacing.s,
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
    paddingHorizontal: spacing.s,
  },
  sparkleRow: { alignItems: 'center' },
  pressed: { opacity: 0.7 },
});
