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
import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import LogoHeader from '@components/LogoHeader';
import type { QuizAnswers } from '@features/reflection-room/api/types';
import { LOGO_HEADER_PAD } from '@features/reflection-room/components/layout';
import TuningIcons, {
  MOTION_WAIT_MS,
} from '@features/reflection-room/components/TuningIcons';
import { QUIZ_TUNING } from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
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

const MIN_DISPLAY_MS = 1500;

// Re-exported for the screen tests.
export { MOTION_WAIT_MS };

const ReflectionRoomLoadingScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<LoadingRouteProps['route']>();
  const journey = useJourney();

  // API call gated by min display time.
  useEffect(() => {
    let cancelled = false;
    const answers = route.params?.answers as QuizAnswers | undefined;

    if (!answers) {
      // Defensive — without answers we have nothing to submit. Route to
      // the landing entry so the user can start over.
      navigation.replace('ReflectionRoom');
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
    <BackgroundWrapper style={styles.bg} scrollable>
      <SafeAreaView style={styles.safe}>
        {/* Figma 7128:5621 header includes Home (handoff §9: Home exits
            without deleting data). */}
        <LogoHeader showHomeButton />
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

          <TuningIcons />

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

const TITLE_TOP_GAP = Math.round(verticalScale(85) - LOGO_HEADER_PAD);

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.l,
    // Figma 7128:5315: the title box sits 85 below the header frame.
    paddingTop: TITLE_TOP_GAP,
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
  // Figma node 7128:5650/5651 — status + body grouped with a 24px gap.
  messageBlock: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.xl,
    // Figma 7128:5650 sits at y=448 with an 8pt top pad, so the status line
    // starts at y=456: 80 below the 70pt icon row (gap 60 + 20).
    marginTop: spacing.l,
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
