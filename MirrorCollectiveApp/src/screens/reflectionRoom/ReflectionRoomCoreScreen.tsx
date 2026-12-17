// @visual-qa reflection-room-entry
/**
 * Reflection Room hub — Dev-Master "Reflection Room CTA" (7128:9712).
 *
 * Where a user with a valid motif session lands (handoff V1.1 §9). Three
 * buttons open Echo Signature, Echo Map and Mirror Moment. The motif art
 * (7128:10043) also opens Echo Signature, as its Figma prototype link does
 * (→ 7128:6439); it dims slightly while pressed and looks unchanged at rest.
 * The info icon opens the Welcome to RR pages (Figma overlay 7128:9701,
 * the same pages as the landing screen). No Recalibrate (owner decision
 * 2026-12-17; Figma has none).
 */
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { MOTIF_SVG } from '@assets/motifs-icons/MotifIconAssets';
import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button';
import LogoHeader from '@components/LogoHeader';
import LandingInfoOverlay from '@features/reflection-room/components/LandingInfoOverlay';
import { RR_HEADER_GAP } from '@features/reflection-room/components/layout';
import RRInfoIcon from '@features/reflection-room/components/RRInfoIcon';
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
// Figma 8406:4661: the title is 217 wide, which wraps it to two lines.
const TITLE_WIDTH = 217;
// Figma 8406:4659: title row 64 high (two 32pt lines); info icon 24 wide.
const TITLE_ROW_HEIGHT = 64;
const INFO_ICON_SIZE = 24;
// Pressed feedback on the motif; no Figma pressed state, kept subtle.
const MOTIF_PRESSED_OPACITY = 0.7;

function motifSvgFor(motifId: MotifId | undefined): string {
  return (motifId && MOTIF_SVG[motifId]) || MOTIF_SVG.spiral;
}

const ReflectionRoomCoreScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { motif } = useJourney();
  const [showInfo, setShowInfo] = useState(false);

  return (
    <BackgroundWrapper style={styles.bg} scrollable>
      <SafeAreaView style={styles.safe}>
        <LogoHeader showHomeButton />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Figma 8406:4659: title centred, info icon pinned right. */}
            <View style={styles.titleRow}>
              <Text style={styles.title} accessibilityRole="header">
                {LANDING.eyebrow}
              </Text>
              <View style={styles.infoWrapper}>
                <TouchableOpacity
                  onPress={() => setShowInfo(true)}
                  accessibilityRole="button"
                  accessibilityLabel="About Reflection Room"
                  testID="rr-hub-info"
                >
                  <RRInfoIcon />
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.subtitle}>{LANDING.subhead}</Text>

            {/* Figma 7128:10043 prototype link → Echo Signature 7128:6439. */}
            <Pressable
              testID="rr-hub-motif"
              onPress={() => navigation.navigate('ReflectionRoomEchoSignature')}
              accessibilityRole="button"
              accessibilityLabel="Open Echo Signature"
              style={({ pressed }) => (pressed ? styles.motifPressed : null)}
            >
              <SvgXml
                xml={motifSvgFor(motif?.motif_id)}
                width={MOTIF_SIZE}
                height={MOTIF_SIZE}
              />
            </Pressable>

            <View style={styles.ctas}>
              <Button
                variant="primary"
                size="L"
                title={LANDING.ctaEchoSignature}
                onPress={() =>
                  navigation.navigate('ReflectionRoomEchoSignature')
                }
                style={styles.cta}
                testID="rr-hub-echo-signature"
              />
              <Button
                variant="primary"
                size="L"
                title={LANDING.ctaEchoMap}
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
          </View>
        </ScrollView>
      </SafeAreaView>
      {/* After the SafeAreaView so the scrim covers the whole screen. */}
      <LandingInfoOverlay
        visible={showInfo}
        onClose={() => setShowInfo(false)}
      />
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    minHeight: TITLE_ROW_HEIGHT,
  },
  // Figma 8406:4662: 24 wide, 8 top padding (on the title's first line).
  infoWrapper: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: INFO_ICON_SIZE,
    paddingVertical: spacing.xs,
    alignItems: 'center',
  },
  title: {
    width: TITLE_WIDTH,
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
  motifPressed: { opacity: MOTIF_PRESSED_OPACITY },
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
