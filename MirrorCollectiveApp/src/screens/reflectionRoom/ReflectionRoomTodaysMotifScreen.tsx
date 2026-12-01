/**
 * Reflection Room — Today's Motif reveal (§12.6, Figma node 7128-5771 success /
 * 7128-6104 error).
 *
 * Renders the motif assigned by /reflection/quiz, sourced from JourneyContext.
 * Handles two states:
 *   - success: TODAY'S MOTIF eyebrow (with info affordance) + motif name
 *     (uppercase) + glyph + why_text + "VIEW ECHO SIGNATURE" CTA.
 *   - error  : §12.7 RESULTS NOT AVAILABLE state with retry CTA back to QuizEntry.
 */

import { useNavigation, useRoute } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { MOTIF_SVG } from '@assets/motifs-icons/MotifIconAssets';
import BackgroundWrapper from '@components/BackgroundWrapper';
import LogoHeader from '@components/LogoHeader';
import GlassCta from '@features/reflection-room/components/GlassCta';
import {
  MOTIF_TAGLINE,
  QUIZ_ERROR,
  TODAYS_MOTIF,
  displayMotifUpper,
} from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
import type { MotifId } from '@features/reflection-room/types/ids';
import {
  fontFamily,
  fontSize,
  lineHeight,
  palette,
  scale,
  spacing,
  textShadow,
} from '@theme';
import type { RootStackParamList } from '@types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type RouteProps = NativeStackScreenProps<
  RootStackParamList,
  'ReflectionRoomTodaysMotif'
>;

const ICON_SIZE = scale(24);
const GLYPH_SIZE = scale(240);

const ReflectionRoomTodaysMotifScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps['route']>();
  const journey = useJourney();

  const error = route.params?.error === true;
  const hasMotif = !error && journey.motif != null;

  if (error) {
    return (
      <ErrorState
        onRetry={() => navigation.replace('ReflectionRoomQuizEntry')}
      />
    );
  }

  if (!hasMotif) {
    // Reached this screen without a motif and without an error flag —
    // bounce to the quiz entry rather than rendering blank.
    return (
      <ErrorState
        onRetry={() => navigation.replace('ReflectionRoomQuizEntry')}
      />
    );
  }

  const motif = journey.motif!;
  const motifNameUpper = displayMotifUpper(motif.motif_id);
  const motifSvg =
    MOTIF_SVG[motif.motif_id] ??
    MOTIF_SVG[(motif.motif_id as MotifId).replace('_', '-')] ??
    '';
  const tagline = MOTIF_TAGLINE[motif.motif_id as MotifId];

  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <LogoHeader />
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Frame 547 (7128:6077): VERTICAL, 24 between rows */}
          <View style={styles.content}>
          {/* Frame 600 (7959:2278): spacer · Heading L title · info, gap 20 */}
          <View style={styles.titleRow}>
            <View style={styles.iconSlot} accessibilityElementsHidden />
            <Text
              style={styles.eyebrow}
              accessibilityRole="header"
              accessibilityLabel={TODAYS_MOTIF.eyebrow}
            >
              {TODAYS_MOTIF.eyebrow}
            </Text>
            <View style={styles.iconSlot} accessibilityElementsHidden>
              <Image
                source={require('@assets/rr-info-icon.png')}
                style={styles.infoIcon}
                resizeMode="contain"
              />
            </View>
          </View>

            <Text style={styles.motifName} accessibilityLabel={motif.motif_name}>
              {motifNameUpper}
            </Text>

            <View style={styles.glyphContainer} accessibilityElementsHidden>
              <SvgXml xml={motifSvg} width="100%" height="100%" />
            </View>

            {/* 7961:2322 — Body S Bold Italic tagline */}
            {tagline ? <Text style={styles.tagline}>{tagline}</Text> : null}

            {/* 7128:6081 — Body S why-text */}
            <Text style={styles.whyText}>{motif.why_text}</Text>
          </View>

          {/* 7128:6082 — Component 5, "Text Button Selected" glow */}
          <GlassCta
            label="VIEW ECHO SIGNATURE"
            accessibilityLabel="View Signature"
            glow="selected"
            onPress={() => navigation.replace('ReflectionRoomEchoSignature')}
          />
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default ReflectionRoomTodaysMotifScreen;

const ErrorState: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <BackgroundWrapper style={styles.bg}>
    <SafeAreaView style={styles.safe}>
      <LogoHeader />
      <ScrollView
        contentContainerStyle={styles.errorScroll}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={styles.errorHeader}
          accessibilityRole="header"
          accessibilityLabel={QUIZ_ERROR.header}
        >
          {QUIZ_ERROR.header}
        </Text>
        <Text style={styles.errorBody}>{QUIZ_ERROR.body}</Text>
        <GlassCta
          glow="selected"
          label="RETAKE QUIZ"
          accessibilityLabel="Retake Quiz"
          onPress={onRetry}
        />
      </ScrollView>
    </SafeAreaView>
  </BackgroundWrapper>
);

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  // Frame 548 (7128:6075): 40 below the header, 40 between content and CTA.
  scroll: {
    alignItems: 'center',
    paddingHorizontal: scale(24),
    // Figma: 40 below the 52px header; LogoHeader already pads 12 below.
    paddingTop: spacing.xxxl - spacing.s,
    paddingBottom: spacing.xxxl,
    gap: spacing.xxxl,
  },
  content: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: spacing.xl,
  },
  // §12.6 eyebrow row — leading spacer + centered title + info icon.
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    gap: spacing.l,
  },
  iconSlot: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoIcon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    tintColor: palette.gold.DEFAULT,
  },
  eyebrow: {
    flex: 1,
    fontFamily: fontFamily.heading,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight.xxl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
  },
  // Heading XL (Cormorant) 40 / 1.3, Glow Drop Shadow #F0D4A8 blur 16.
  motifName: {
    alignSelf: 'stretch',
    fontFamily: fontFamily.heading,
    fontSize: 40,
    lineHeight: 52,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    textShadowColor: textShadow.glowHero.color,
    textShadowOffset: textShadow.glowHero.offset,
    textShadowRadius: textShadow.glowHero.radius,
  },
  // Body S Bold Italic (Inter SemiBold Italic 16 / 24). Inter SemiBold Italic
  // is not bundled, so Medium Italic is the closest shipped weight.
  tagline: {
    alignSelf: 'stretch',
    fontFamily: fontFamily.bodyMediumItalic,
    fontWeight: '600',
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  glyphContainer: {
    width: GLYPH_SIZE,
    height: GLYPH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whyText: {
    alignSelf: 'stretch',
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  // §12.7 error state.
  errorScroll: {
    alignItems: 'center',
    paddingHorizontal: scale(24),
    paddingBottom: spacing.xxxl,
    gap: spacing.xxxl,
    flexGrow: 1,
    justifyContent: 'center',
  },
  errorHeader: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  errorBody: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
    paddingHorizontal: spacing.s,
  },
});
