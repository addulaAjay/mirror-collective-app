// @visual-qa reflection-room-entry
/**
 * Reflection Room hub — Dev-Master "Reflection Room CTA" (7128:9712).
 *
 * Where a user with a valid motif session lands (handoff V1.1 §9). The motif
 * opens Echo Signature; the two CTAs open Echo Map and Mirror Moment.
 * Recalibrate is the §8 voluntary retake: it opens the quiz, and the current
 * session stays until the retake succeeds.
 */
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { MOTIF_SVG } from '@assets/motifs-icons/MotifIconAssets';
import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button';
import LogoHeader from '@components/LogoHeader';
import { RR_HEADER_GAP } from '@features/reflection-room/components/layout';
import { LANDING } from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
import type { MotifId } from '@features/reflection-room/types/ids';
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

const MOTIF_SIZE = 160; // Figma 7128:10043
const CONTENT_WIDTH = scale(345);
const CTA_WIDTH = scale(245);

function motifSvgFor(motifId: MotifId | undefined): string {
  return (motifId && MOTIF_SVG[motifId]) || MOTIF_SVG.spiral;
}

const ReflectionRoomCoreScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { motif } = useJourney();

  return (
    <BackgroundWrapper style={styles.bg} variant="starfield">
      <SafeAreaView style={styles.safe}>
        <LogoHeader showHomeButton />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <Text style={styles.title} accessibilityRole="header">
              {LANDING.eyebrow}
            </Text>
            <Text style={styles.subtitle}>{LANDING.subhead}</Text>

            <Pressable
              onPress={() => navigation.navigate('ReflectionRoomEchoSignature')}
              accessibilityRole="button"
              accessibilityLabel={`${
                motif?.motif_name ?? 'Motif'
              }. View Echo Signature`}
              testID="rr-hub-motif"
            >
              <SvgXml
                xml={motifSvgFor(motif?.motif_id)}
                width={MOTIF_SIZE}
                height={MOTIF_SIZE}
              />
            </Pressable>

            <Text style={styles.tapHint}>{LANDING.motifTapHint}</Text>

            <View style={styles.ctas}>
              <Button
                variant="primary"
                size="L"
                title={LANDING.ctaOpenEchoMap}
                onPress={() => navigation.navigate('ReflectionRoomEchoMap')}
                style={styles.cta}
                testID="rr-hub-echo-map"
              />
              <Button
                variant="primary"
                size="L"
                title={LANDING.ctaMirrorMoment}
                onPress={() =>
                  navigation.navigate('ReflectionRoomMirrorMoment')
                }
                style={styles.cta}
                testID="rr-hub-mirror-moment"
              />
            </View>

            <Text style={styles.resetNote}>{LANDING.resetNote}</Text>

            <Button
              variant="link"
              size="S"
              title={LANDING.recalibrate}
              accessibilityLabel="Recalibrate: retake the Reflection Room quiz"
              onPress={() => navigation.navigate('ReflectionRoomQuiz')}
              testID="rr-hub-recalibrate"
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default ReflectionRoomCoreScreen;

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  scrollContent: {
    alignItems: 'center',
    paddingTop: RR_HEADER_GAP, // Figma: 40 gap below the header
    paddingBottom: spacing.xxxl,
  },
  // Figma 7128:10039 — 345 wide column, 28 gap.
  content: {
    width: CONTENT_WIDTH,
    alignItems: 'center',
    gap: spacing.xl + spacing.xxs, // Figma 28 (no single token)
  },
  title: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
  tapHint: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.m,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    width: scale(325),
  },
  // Figma 7128:10045 — 245 wide, 16 gap.
  ctas: {
    width: CTA_WIDTH,
    gap: spacing.m,
  },
  cta: { alignSelf: 'stretch' },
  resetNote: {
    // Figma 7128:10037: 40 from the CTAs to the note (content gap 28 + 12).
    marginTop: spacing.s,
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
});
