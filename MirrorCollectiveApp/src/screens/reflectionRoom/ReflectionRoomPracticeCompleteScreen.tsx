/**
 * Reflection Room — Practice Complete (§12.10 complete state).
 *
 * Refined to match Figma node 7128:8153 (Mirror Moment - Practice Completion):
 *   - Title row: back arrow + centered "PRACTICE COMPLETE" heading
 *     (Cormorant Garamond 28 / lineHeight 32, gold, glow shadow).
 *   - Decorative echo-signature waveform + glowing focal dot (the same curve
 *     used on the Mirror Moment screen).
 *   - Body confirmation copy (Inter 16 / 24, Text/Paragraph-2 = #fdfdf9).
 *   - Glass CTA(s): Transparent White Gradient fill, 0.5px Border/Subtle
 *     (#a3b3cc), Radius/M (16), Spacing M/S padding, gold Cormorant 24 uppercase.
 *
 * Renders the canonical PRACTICE COMPLETE confirmation + the three post-
 * completion CTAs from §12.10:
 *   - Back to Reflection Room
 *   - Back Home
 *   - View Updated Echo Map (optional)
 *
 * The cached snapshot has already been refreshed by
 * ReflectionRoomPracticeOverlayScreen via setSnapshot() before navigating
 * here, so subsequent screens (Echo Signature, Echo Map, Mirror Moment)
 * see the new state without re-fetching.
 */

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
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
import LogoHeader from '@components/LogoHeader';
import { MIRROR_MOMENT } from '@features/reflection-room/copy/strings';
import {
  borderWidth,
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


type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const { width: screenWidth } = Dimensions.get('window');

// Decorative echo-signature curve (Figma node 7128:8487) — same gradient
// wave and glowing marker (7128:8488) as Mirror Moment.
const WAVE_WIDTH = Math.min(345, screenWidth - 48);
const WAVE_HEIGHT = (WAVE_WIDTH * 160.86) / 345;
// Marker centre relative to the wave box: (174.5, 135.5) of 345 × 160.86.
const DOT_SIZE = 15;
const DOT_LEFT = (WAVE_WIDTH * 174.5) / 345 - DOT_SIZE / 2;
const DOT_TOP = (WAVE_HEIGHT * 135.5) / 160.86 - DOT_SIZE / 2;

const GLASS_GRADIENT = [
  glassGradient.echoSecondary.start, // Figma: Transparent White Gradient 1%
  glassGradient.echoSecondary.end, //   → 0%
];

interface CtaProps {
  label: string;
  onPress: () => void;
  testID?: string;
}

/**
 * Glass CTA matching Figma "Component 9" (node I7128:8490;125:342):
 * Transparent White Gradient fill, 0.5px Border/Subtle, Radius/M,
 * Spacing M/S padding, gold Cormorant uppercase label with glow.
 */
const GlassCta: React.FC<CtaProps> = ({ label, onPress, testID }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
    testID={testID}
    style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
  >
    <LinearGradient
      colors={GLASS_GRADIENT}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
    <Text style={styles.ctaText}>{label}</Text>
  </Pressable>
);

const ReflectionRoomPracticeCompleteScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();

  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <LogoHeader />
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Title row — back arrow + centered heading (Figma node 7128:8482) */}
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
                style={styles.iconImg}
                resizeMode="contain"
              />
            </Pressable>
            <Text
              style={styles.eyebrow}
              accessibilityRole="header"
              accessibilityLabel={MIRROR_MOMENT.completeHeader}
            >
              {MIRROR_MOMENT.completeHeader}
            </Text>
          </View>

          {/* Decorative echo-signature waveform + glowing focal dot */}
          {/* Frame 610 (7128:8485): 24px empty row + wave, gap 2 */}
          <View style={styles.waveBlock} accessibilityElementsHidden>
            <View style={styles.waveSpacer} />
            <View style={{ width: WAVE_WIDTH, height: WAVE_HEIGHT }}>
              <SvgXml
                xml={MIRROR_MOMENT_WAVE_SVG}
                width={WAVE_WIDTH}
                height={WAVE_HEIGHT}
              />
              <View
                style={[styles.waveGlowDot, { left: DOT_LEFT, top: DOT_TOP }]}
                pointerEvents="none"
              >
                <SvgXml
                  xml={MIRROR_MOMENT_DOT_SVG}
                  width={DOT_SIZE}
                  height={DOT_SIZE}
                />
              </View>
            </View>
          </View>

          <Text style={styles.body}>{MIRROR_MOMENT.completeBody}</Text>

          {/* Component 9 (7128:8490) — single CTA to the core Reflection Room */}
          <GlassCta
            label={MIRROR_MOMENT.postCompleteCta}
            onPress={() => navigation.navigate('ReflectionRoomCore')}
          />
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default ReflectionRoomPracticeCompleteScreen;

const ICON_BUTTON_SIZE = 24;

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  // Frame 512 (7128:8480): 40 below the header (LogoHeader pads 12),
  // sections gap 34.
  scroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl - spacing.s,
    paddingBottom: spacing.xxxl,
    gap: 34,
  },
  // Frame 582 (7128:8482): back arrow + flex title.
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  iconButton: {
    width: ICON_BUTTON_SIZE,
    height: ICON_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImg: {
    width: ICON_BUTTON_SIZE,
    height: ICON_BUTTON_SIZE,
    tintColor: palette.gold.DEFAULT,
  },
  eyebrow: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'], // Figma: font/size/2XL (28)
    lineHeight: lineHeight.xl, // Figma: font/line-height/XL (32)
    color: palette.gold.DEFAULT, // Figma: Text/Paragraph-1 (#f2e1b0)
    textAlign: 'center',
    flex: 1,
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  waveBlock: {
    alignItems: 'center',
    gap: 2,
  },
  waveSpacer: { height: 24 },
  // Glowing focal dot (7128:8488): Figma drop shadow #C59D5F, blur 17.
  waveGlowDot: {
    position: 'absolute',
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: radius.full,
    shadowColor: palette.gold.dark,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 17,
    elevation: 12,
  },
  body: {
    fontFamily: fontFamily.body, // Figma: font/family/Body (Inter)
    fontSize: fontSize.s, // Figma: font/size/S (16)
    lineHeight: lineHeight.m, // Figma: font/line-height/M (24)
    color: palette.gold.subtlest, // Figma: Text/Paragraph-2 (#fdfdf9)
    textAlign: 'center',
  },
  // Figma "Component 9" (node 7128:8490): full-width (332 within the 345 frame),
  // 52px tall, Radius/M, 0.5px Border/Subtle, glass gradient fill.
  cta: {
    alignSelf: 'center',
    minHeight: 52,
    paddingVertical: spacing.s, // Figma: Spacing/S (12)
    paddingHorizontal: spacing.m, // Figma: Spacing/M (16)
    borderRadius: radius.m, // Figma: Radius/M (16)
    borderWidth: borderWidth.thin, // Figma: 0.5px
    borderColor: palette.navy.light, // Figma: Border/Subtle (#a3b3cc)
    backgroundColor: palette.neutral.transparent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: palette.gold.DEFAULT, // #F2E2B1
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25, // Figma: shadow rgba(242,226,177,0.25) blur 16
    shadowRadius: 16,
    elevation: 6,
  },
  ctaText: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl, // Figma: font/size/XL (24)
    lineHeight: fontSize['2xl'], // Figma: lineHeight 28
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    textTransform: 'uppercase',
    textShadowColor: textShadow.warmGlow.color,
    textShadowOffset: textShadow.warmGlow.offset,
    textShadowRadius: textShadow.warmGlow.radius,
  },
  pressed: { opacity: 0.7 },
});
