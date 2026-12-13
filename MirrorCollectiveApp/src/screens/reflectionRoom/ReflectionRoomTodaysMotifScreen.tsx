// @visual-qa reflection-room-entry
/**
 * Reflection Room — Today's Motif reveal. Dev-Master "Today's Motif"
 * (7128:5771) and "Today's motif - error" (7128:6104).
 *
 * Shown after a successful quiz (handoff V1.1 §9): the assigned motif, its
 * tagline (`why_text`), the app-local description paragraph when the motif
 * has one (Figma 7128:6081, Spiral only so far) and VIEW ECHO SIGNATURE. A failed or abandoned quiz
 * lands on the error state, whose RETAKE QUIZ goes straight back to the quiz;
 * the previous motif session, if any, is untouched (§8).
 */

import { useNavigation, useRoute } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { MOTIF_SVG } from '@assets/motifs-icons/MotifIconAssets';
import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button';
import LogoHeader from '@components/LogoHeader';
import InfoOverlay from '@features/reflection-room/components/InfoOverlay';
import {
  LOGO_HEADER_PAD,
  RR_HEADER_GAP,
} from '@features/reflection-room/components/layout';
import RRInfoIcon from '@features/reflection-room/components/RRInfoIcon';
import {
  QUIZ_ERROR,
  TODAYS_MOTIF,
  displayMotifUpper,
} from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
import {
  fontFamily,
  fontSize,
  lineHeight,
  scale,
  spacing,
  textShadow,
  theme,
} from '@theme';
import type { RootStackParamList } from '@types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProps = NativeStackScreenProps<
  RootStackParamList,
  'ReflectionRoomTodaysMotif'
>;

const ICON_SIZE = 24;
const GLYPH_SIZE = 240; // Figma 7128:6080
const MOTIF_NAME_SIZE = 40; // Figma "Heading XL" — no fontSize token at 40
const MOTIF_NAME_LINE = 52; // 40 × 1.3
const CONTENT_WIDTH = scale(345);
const ERROR_TOP_GAP = 180; // Figma 7128:6408: header → message block
const ERROR_CTA_GAP = 112; // Figma 7128:6410: message bottom (120) → CTA top (232)

const ReflectionRoomTodaysMotifScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps['route']>();
  const { motif } = useJourney();

  const retake = () => navigation.replace('ReflectionRoomQuiz');
  const [showInfo, setShowInfo] = useState(false);
  const description =
    motif == null ? undefined : TODAYS_MOTIF.description[motif.motif_id];

  if (route.params?.error === true || motif == null) {
    return <ErrorState onRetry={retake} />;
  }

  return (
    <BackgroundWrapper style={styles.bg} scrollable>
      <SafeAreaView style={styles.safe}>
        {/* Header and content are hidden from VoiceOver and TalkBack together
            while the info is open (accessibilityViewIsModal is iOS-only). */}
        <View
          style={styles.flex}
          accessibilityElementsHidden={showInfo}
          importantForAccessibility={showInfo ? 'no-hide-descendants' : 'auto'}
          testID="rr-motif-background"
        >
          <LogoHeader showHomeButton />
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.content}>
              {/* Figma 7959:2278 — spacer, centred title, info icon. */}
              <View style={styles.titleRow}>
                <View style={styles.iconSlot} />
                <Text style={styles.eyebrow} accessibilityRole="header">
                  {TODAYS_MOTIF.eyebrow}
                </Text>
                <Pressable
                  onPress={() => setShowInfo(true)}
                  accessibilityRole="button"
                  accessibilityLabel="About Today’s Motif"
                  hitSlop={8}
                  style={styles.iconSlot}
                >
                  <RRInfoIcon />
                </Pressable>
              </View>

              <Text
                style={styles.motifName}
                accessibilityLabel={motif.motif_name}
              >
                {displayMotifUpper(motif.motif_id)}
              </Text>

              <View accessibilityElementsHidden>
                <SvgXml
                  xml={MOTIF_SVG[motif.motif_id] ?? MOTIF_SVG.spiral}
                  width={GLYPH_SIZE}
                  height={GLYPH_SIZE}
                />
              </View>

              <Text style={styles.tagline}>{motif.why_text}</Text>
              {description ? (
                <Text style={styles.description} testID="rr-motif-description">
                  {description}
                </Text>
              ) : null}
            </View>

            <Button
              variant="primary"
              size="L"
              title="VIEW ECHO SIGNATURE"
              accessibilityLabel="View Echo Signature"
              onPress={() => navigation.replace('ReflectionRoomEchoSignature')}
              testID="rr-motif-view-signature"
            />
          </ScrollView>
        </View>
      </SafeAreaView>
      {/* Outside the SafeAreaView so the scrim also dims the insets. */}
      {showInfo && (
        <InfoOverlay
          pages={[TODAYS_MOTIF.infoOverlay]}
          onDismiss={() => setShowInfo(false)}
        />
      )}
    </BackgroundWrapper>
  );
};

export default ReflectionRoomTodaysMotifScreen;

const ErrorState: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <BackgroundWrapper style={styles.bg} scrollable>
    <SafeAreaView style={styles.safe}>
      <LogoHeader showHomeButton />
      <ScrollView
        contentContainerStyle={styles.errorScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.errorText}>
          <Text style={styles.errorHeader} accessibilityRole="header">
            {QUIZ_ERROR.header}
          </Text>
          <Text style={styles.body}>{QUIZ_ERROR.body}</Text>
        </View>
        <Button
          variant="primary"
          size="L"
          title="RETAKE QUIZ"
          accessibilityLabel="Retake quiz"
          onPress={onRetry}
          testID="rr-motif-retake"
        />
      </ScrollView>
    </SafeAreaView>
  </BackgroundWrapper>
);

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  // Figma 7128:6075 — 40 below the header, 40 between content and CTA.
  scroll: {
    alignItems: 'center',
    paddingTop: RR_HEADER_GAP,
    paddingBottom: spacing.xxxl,
    gap: spacing.xxxl,
  },
  // Figma 7128:6077 — 345 wide; 548 tall with space-between ≈ 24 gaps.
  content: {
    width: CONTENT_WIDTH,
    alignItems: 'center',
    gap: spacing.xl,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: spacing.l,
  },
  iconSlot: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Heading L (Cormorant) 32/40, paragraph-1.
  eyebrow: {
    flex: 1,
    fontFamily: fontFamily.heading,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight.xxl,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
  },
  // Heading XL (Cormorant) 40/1.3, glow 16 #F0D4A8.
  motifName: {
    fontFamily: fontFamily.heading,
    fontSize: MOTIF_NAME_SIZE,
    lineHeight: MOTIF_NAME_LINE,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    textShadowColor: textShadow.glowStrong.color,
    textShadowOffset: textShadow.glowStrong.offset,
    textShadowRadius: textShadow.glowStrong.radius,
  },
  // Figma 7961:2322: Inter SemiBold Italic 16/24, paragraph-2. SemiBold
  // Italic isn't bundled; Medium Italic is the closest weight (font gap in
  // the QA report).
  tagline: {
    fontFamily: fontFamily.bodyMediumItalic,
    fontStyle: 'italic',
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
    alignSelf: 'stretch',
  },
  // Figma 7128:6081: Body S 16/24, paragraph-2, 24 under the tagline
  // (the content column gap).
  description: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
    alignSelf: 'stretch',
  },
  // Figma 7128:6408 / 7128:6410.
  errorScroll: {
    alignItems: 'center',
    paddingTop: ERROR_TOP_GAP - LOGO_HEADER_PAD,
    paddingBottom: spacing.xxxl,
    gap: ERROR_CTA_GAP,
  },
  errorText: {
    width: CONTENT_WIDTH,
    alignItems: 'center',
    gap: spacing.xxxl,
  },
  // Heading M (Cormorant) 28/32, glow.
  errorHeader: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  // Body S 16/24, paragraph-2.
  body: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
});
