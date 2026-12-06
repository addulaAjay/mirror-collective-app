// @visual-qa reflection-room-entry
/**
 * Reflection Room — Tuning state (§12.5, Figma node 4654-3272 frame 6).
 *
 * The post-submit screen between the quiz and Today's Motif. Owns the
 * POST /reflection/quiz network call so the user sees the tuning copy
 * during the wait.
 *
 * Behavior:
 *  - Receives QuizAnswers as a route param.
 *  - On mount: calls postQuiz(); waits for both the API response AND a
 *    minimum visual hold (1500ms) so the screen never flashes by.
 *  - On success: caches session + motif in JourneyContext, replaces
 *    nav with Today's Motif.
 *  - On error: replaces nav with Today's Motif in error mode (renders
 *    the §12.7 RESULTS NOT AVAILABLE state with a retry CTA).
 *  - Keeps the existing staggered-icon animation as a non-blocking
 *    decoration. With the user's reduced-motion preference or the OS
 *    Reduce Motion setting on, the icons show at once (handoff V1.1 §14).
 */

import { useNavigation, useRoute } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import LogoHeader from '@components/LogoHeader';
import type { QuizAnswers } from '@features/reflection-room/api/types';
import { QUIZ_TUNING } from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
import { useReflectionRoomPrefs } from '@features/reflection-room/state/useReflectionRoomPrefs';
import { getRRClientV11 } from '@features/reflection-room/v11';
import {
  submitQuiz,
  toJourneyMotif,
} from '@features/reflection-room/v11/roomEntry';
import {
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

type LoadingRouteProps = NativeStackScreenProps<
  RootStackParamList,
  'ReflectionRoomLoading'
>;

const ICONS = [
  require('@assets/reflection-loading-icon-4.png'),
  require('@assets/reflection-loading-icon-1.png'),
  require('@assets/reflection-loading-icon-2.png'),
  require('@assets/reflection-loading-icon-3.png'),
];

const ICON_SIZE = 70;
const ICON_START_SCALE = 0.15;
const STAGGER_DELAY_MS = 400;
const ANIM_DURATION_MS = 500;
const MIN_DISPLAY_MS = 1500;
/**
 * Longest wait for the motion answer (user flags + OS setting). After it the
 * icons appear at once without animation, so a slow GET /me/preferences
 * never leaves the screen without icons.
 */
export const MOTION_WAIT_MS = 300;

const ReflectionRoomLoadingScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<LoadingRouteProps['route']>();
  const journey = useJourney();
  const { reduced_motion, motion_known } = useReflectionRoomPrefs();
  const scales = useRef(
    ICONS.map(() => new Animated.Value(ICON_START_SCALE)),
  ).current;
  const opacities = useRef(ICONS.map(() => new Animated.Value(0))).current;

  // Decorative stagger animation — runs once, after the user's
  // reduced-motion preference and the OS setting are both known. With
  // reduced motion the icons appear at once, fully visible (§14). If the
  // answer takes longer than MOTION_WAIT_MS, reduced motion is assumed.
  const started = useRef(false);
  const [motionTimedOut, setMotionTimedOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setMotionTimedOut(true), MOTION_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (started.current) return;
    if (!motion_known && !motionTimedOut) return;
    started.current = true;
    if (reduced_motion || !motion_known) {
      scales.forEach(v => v.setValue(1));
      opacities.forEach(v => v.setValue(1));
      return;
    }
    const animations = ICONS.map((_, i) =>
      Animated.sequence([
        Animated.delay(i * STAGGER_DELAY_MS),
        Animated.parallel([
          Animated.spring(scales[i], {
            toValue: 1,
            friction: 5,
            tension: 60,
            useNativeDriver: true,
          }),
          Animated.timing(opacities[i], {
            toValue: 1,
            duration: ANIM_DURATION_MS,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    Animated.parallel(animations).start();
  }, [motion_known, motionTimedOut, opacities, reduced_motion, scales]);

  // API call gated by min display time.
  useEffect(() => {
    let cancelled = false;
    const answers = route.params?.answers as QuizAnswers | undefined;

    if (!answers) {
      // Defensive — without answers we have nothing to submit. Route to
      // QuizEntry so the user can start over.
      navigation.replace('ReflectionRoomQuizEntry');
      return;
    }

    const startedAt = Date.now();

    void (async () => {
      // rr-1.1: the session is saved only on success, so a failed
      // Recalibrate keeps the previous motif (handoff §8).
      const result = await submitQuiz(getRRClientV11(), answers);
      if (cancelled) return;
      const wait = Math.max(0, MIN_DISPLAY_MS - (Date.now() - startedAt));
      setTimeout(() => {
        if (cancelled) return;
        if (result.ok) {
          journey.setSession({
            sessionId: result.session.id,
            motif: toJourneyMotif(result.session),
          });
          navigation.replace('ReflectionRoomTodaysMotif');
        } else {
          navigation.replace('ReflectionRoomTodaysMotif', {
            error: true,
            errorCode: result.code,
          });
        }
      }, wait);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.answers]);

  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <LogoHeader />
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Text
            style={styles.eyebrow}
            accessibilityRole="header"
            accessibilityLabel={QUIZ_TUNING.eyebrow}
          >
            {QUIZ_TUNING.eyebrow}
          </Text>

          <View style={styles.iconsRow} accessibilityElementsHidden>
            {ICONS.map((icon, i) => (
              <Animated.View
                key={i}
                testID="rr-loading-icon"
                style={[
                  styles.iconContainer,
                  {
                    transform: [{ scale: scales[i] }],
                    opacity: opacities[i],
                  },
                ]}
              >
                <Image source={icon} style={styles.icon} resizeMode="contain" />
              </Animated.View>
            ))}
          </View>

          <View style={styles.messageBlock}>
            <Text style={styles.status}>{QUIZ_TUNING.status}</Text>
            <Text style={styles.body}>{QUIZ_TUNING.body}</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default ReflectionRoomLoadingScreen;

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.l,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxxl,
    // Figma: 60px between the tuning title and the icon row (node 7128:5622).
    gap: verticalScale(60),
  },
  eyebrow: {
    fontFamily: fontFamily.heading,
    // Figma Heading M (Cormorant): 2XL/28 with XL/32 line-height, no tracking.
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT, // text/paragraph-1 (#f2e2b1)
    textAlign: 'center',
    // Title wraps to two lines at 265px per the Figma frame (node 7128:5623).
    maxWidth: scale(265),
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  iconsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    // Figma: 20px gap between the tuning glyphs (node 7128:5624).
    gap: spacing.l,
  },
  iconContainer: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: '100%', height: '100%' },
  // Figma node 7128:5650/5651 — status + body grouped with a 24px gap.
  messageBlock: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.xl,
  },
  status: {
    fontFamily: fontFamily.heading,
    // Figma Heading M (Cormorant): 2XL/28 with XL/32 line-height.
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.subtlest, // text/paragraph-2 (#fdfdf9)
    textAlign: 'center',
  },
  body: {
    fontFamily: fontFamily.body,
    // Figma Body S (Inter): S/16 with M/24 line-height.
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest, // text/paragraph-2 (#fdfdf9)
    textAlign: 'center',
    paddingHorizontal: spacing.s,
  },
});
