// @visual-qa reflection-room-mirror-moment
/**
 * Reflection Room — Practice Complete (rr-1.1). Dev-Master 7128:8153:
 * back arrow + PRACTICE COMPLETE, the Mirror Moment wave, body copy, CTAs.
 *
 * Opened by Mirror Moment only after the server accepted the completion
 * (handoff V1.1 §9, §13). Mirror Moment has already asked the shared
 * snapshot store to refresh; the app never changes a score itself.
 *
 * Copy is the handoff's "Practice saved. One small step taken." (§14
 * "Practice completion language"): it confirms a recorded action and never
 * claims a pattern improved. Back to Reflection Room and Back Home remain
 * (§9); the old "View Updated Echo Map" CTA is gone because nothing on the map
 * changes from a practice.
 */

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button';
import LogoHeader from '@components/LogoHeader';
import { RR_HEADER_GAP } from '@features/reflection-room/components/layout';
import MomentWave from '@features/reflection-room/components/MomentWave';
import { MIRROR_MOMENT } from '@features/reflection-room/copy/strings';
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

const ReflectionRoomPracticeCompleteScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { backToReflectionRoom, backHome } = MIRROR_MOMENT.postCompleteCtas;

  return (
    <BackgroundWrapper style={styles.bg} variant="starfield">
      <SafeAreaView style={styles.safe}>
        <LogoHeader showHomeButton />
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Figma 7128:8482 — back arrow + heading. */}
          <View style={styles.titleRow}>
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel={MIRROR_MOMENT.backNav}
              hitSlop={8}
              style={styles.iconSlot}
            >
              <Image
                source={require('@assets/back-arrow.png')}
                style={styles.backArrow}
                resizeMode="contain"
              />
            </Pressable>
            {/* Figma 7128:8483: one line, no right spacer. */}
            <Text
              style={styles.eyebrow}
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={TITLE_MIN_SCALE}
            >
              {MIRROR_MOMENT.completeHeader}
            </Text>
          </View>

          <View style={styles.wave}>
            <MomentWave />
          </View>

          <Text style={styles.body} accessibilityLiveRegion="polite">
            {MIRROR_MOMENT.completeBody}
          </Text>

          <View style={styles.ctas}>
            <Button
              variant="primary"
              size="L"
              title={backToReflectionRoom.toUpperCase()}
              accessibilityLabel={backToReflectionRoom}
              onPress={() => navigation.navigate('ReflectionRoomCore')}
              style={styles.roomCta}
              textStyle={styles.roomCtaText}
              testID="rr-complete-room"
            />
            <Button
              variant="link"
              size="L"
              title={backHome.toUpperCase()}
              accessibilityLabel={backHome}
              onPress={() => navigation.navigate('TalkToMirror')}
              testID="rr-complete-home"
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default ReflectionRoomPracticeCompleteScreen;

const ICON = 24;
// Auto-fit may shrink the title a little on narrow screens, never to a few
// points (a fractional layout once collapsed it to ~5pt on iOS).
const TITLE_MIN_SCALE = 0.7;
const CONTENT_WIDTH = scale(345);

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  // Figma 7128:8478: 40 below the header, 34 between sections.
  scroll: {
    alignSelf: 'center',
    width: CONTENT_WIDTH,
    paddingTop: RR_HEADER_GAP,
    paddingBottom: spacing.xxxl,
    gap: 34,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  iconSlot: {
    width: ICON,
    height: ICON,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: { width: ICON, height: ICON, tintColor: palette.gold.DEFAULT },
  // Heading M 28/32, paragraph-1, glow.
  eyebrow: {
    flex: 1,
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  // Figma 7128:8487: the wave sits 26 below the info row of Mirror Moment.
  wave: { paddingTop: ICON + 2 },
  // Body S 16/24, paragraph-2.
  body: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  ctas: { alignItems: 'center', gap: spacing.s },
  roomCta: { alignSelf: 'stretch' },
  // The handoff label is longer than Figma's "GO TO REFLECTION ROOM"; Heading
  // XS (20) keeps it on one line at 345 wide.
  roomCtaText: { fontSize: fontSize.l },
});
