// @visual-qa reflection-room-launch
/**
 * Reflection Room landing fail state — Dev-Master 7128:10048 ("Reflection
 * Room - fail state"): header with Home, RESULTS NOT AVAILABLE 110 below it,
 * the landing archway, the body line, then TRY AGAIN.
 *
 * Figma column (7128:10355): title · 30 · art 317x300 · 30 · body; TRY AGAIN
 * ~40 under the body. Background stays the flat dark BackgroundWrapper
 * default (Figma's gradient is outdated — owner decision, as on the entry).
 * On short screens the archway shrinks so TRY AGAIN stays above the fold.
 */
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button';
import LogoHeader from '@components/LogoHeader';
import {
  fontFamily,
  fontSize,
  lineHeight,
  spacing,
  textShadow,
  theme,
} from '@theme';
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import { LANDING } from '../copy/strings';

import LandingArt from './LandingArt';
import { RR_FAIL_TOP_GAP } from './layout';
import { useLandingArtFit } from './useLandingArtFit';

// Figma 7128:10355 column gap. No spacing token at 30 (l=20, xl=24, xxl=32).
const FAIL_COLUMN_GAP = 30;

export interface LandingFailStateProps {
  onRetry: () => void;
  /** A retry is running: TRY AGAIN is disabled until it settles. */
  retrying: boolean;
}

const LandingFailState: React.FC<LandingFailStateProps> = ({
  onRetry,
  retrying,
}) => {
  const { artHeight, onLayout, onContentSizeChange } = useLandingArtFit();
  return (
    <BackgroundWrapper style={styles.bg} scrollable>
      <SafeAreaView style={styles.safe}>
        <LogoHeader showHomeButton />
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          onLayout={onLayout}
          onContentSizeChange={onContentSizeChange}
        >
          <View style={styles.column} testID="rr-landing-fail">
            <Text
              style={styles.header}
              accessibilityRole="header"
              maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
            >
              {LANDING.failHeader}
            </Text>
            <LandingArt height={artHeight} testID="rr-landing-fail-art" />
            <Text
              style={styles.body}
              maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
            >
              {LANDING.failBody}
            </Text>
          </View>
          <Button
            variant="primary"
            size="L"
            title={LANDING.failRetry}
            accessibilityLabel="Try loading again"
            onPress={onRetry}
            disabled={retrying}
            testID="rr-landing-fail-retry"
          />
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default LandingFailState;

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  // 110 below the header; ~40 from the body to TRY AGAIN. No side padding
  // on the column: the one-line heading needs the full SE width (Mirror
  // Moment's error does the same); the body keeps Figma's 24 sides.
  scroll: {
    alignItems: 'center',
    paddingTop: RR_FAIL_TOP_GAP,
    paddingBottom: spacing.xl,
    gap: spacing.xxxl,
  },
  column: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: FAIL_COLUMN_GAP,
  },
  // Heading M (Cormorant) 28/32, paragraph-1, glow 10 #F0D4A8 30%.
  header: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  // Body S (Inter) 16/24, paragraph-2.
  body: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
});
