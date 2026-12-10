// @visual-qa reflection-room-echo-signature
/**
 * Echo Signature recognition card (rr-1.1) — Dev-Master 7128:6439, cards
 * 7938:2850 / 7938:2858 / 7938:2867.
 *
 *   ┃ [icon]  FAMILY - Trend            (or "- Building history")
 *   ┃ reflection line (italic, from the snapshot)
 *
 * The one recognition card of handoff V1.1 §9: icon, family, trend or
 * Building history, and the snapshot's reflection line. It is not a button —
 * the old Signature practice CTA is removed in V1.1; practices live in Mirror
 * Moment. Every dynamic line comes from the snapshot; the card adds only the
 * family display name and the trend label.
 *
 * Left accent border = trend colour (Building history = neutral grey). The
 * fill is the transparent-white glass gradient as a background-only layer
 * (pitfall P1).
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SvgXml } from 'react-native-svg';

import {
  borderWidth,
  fontFamily,
  fontSize,
  glassGradient,
  lineHeight,
  moderateScale,
  palette,
  spacing,
  verticalScale,
} from '@theme';
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import {
  BUILDING_HISTORY,
  displayLoopName,
  displayLoopUpper,
  toneMapLabel,
  trendSignatureLabel,
} from '../copy/strings';
import type { LoopV11 } from '../v11/types';

import { signatureIconBox, signatureIconXml } from './loopIcons';
import { trendColor } from './trendColors';

export interface EchoSignatureCardProps {
  loop: LoopV11;
}

/** Figma: fixed 120pt; min so long first-observed lines never clip. */
const CARD_MIN_HEIGHT = verticalScale(120);

/** "Overwhelm, Rising, high intensity. <line>" — §14 accessible text. */
export function signatureCardLabel(loop: LoopV11): string {
  const trend =
    loop.trend_state === null
      ? BUILDING_HISTORY
      : toneMapLabel(loop.trend_state);
  return `${displayLoopName(loop.loop_family)}, ${trend}, ${
    loop.intensity_label
  } intensity. ${loop.reflection_line}`;
}

/**
 * Figma 7938:2852: the icon frame is 40pt tall and as wide as the glyph
 * (drop 26, flame 28, candle 13); the SVG is cropped to its glyph so it fills
 * the frame exactly.
 */
const LoopIcon: React.FC<{ loop: LoopV11 }> = ({ loop }) => {
  const box = signatureIconBox(loop.loop_family);
  const width = moderateScale(box.width);
  const height = moderateScale(box.height);
  return (
    <View style={{ width, height }}>
      <SvgXml
        xml={signatureIconXml(loop.loop_family)}
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid meet"
      />
    </View>
  );
};

const EchoSignatureCard: React.FC<EchoSignatureCardProps> = ({ loop }) => (
  <View
    testID="rr-signature-card"
    accessible
    accessibilityLabel={signatureCardLabel(loop)}
    style={[styles.card, { borderLeftColor: trendColor(loop.trend_state) }]}
  >
    <LinearGradient
      colors={[
        glassGradient.echoSecondary.start,
        glassGradient.echoSecondary.end,
      ]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
    <View style={styles.row}>
      <LoopIcon loop={loop} />
      {/* Figma 7938:2854: family and trend are two texts 8pt apart; a long
          trend wraps whole onto a centred second line. */}
      <View style={styles.headingRow} testID="rr-signature-card-heading">
        <Text
          style={styles.heading}
          maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
        >
          {displayLoopUpper(loop.loop_family)}
        </Text>
        <Text
          style={styles.heading}
          maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
        >
          {trendSignatureLabel(loop.trend_state)}
        </Text>
      </View>
    </View>
    <Text style={styles.reflection}>{loop.reflection_line}</Text>
  </View>
);

export default EchoSignatureCard;

const styles = StyleSheet.create({
  // Figma: 329 wide (fills the 8pt-inset list), 120 tall, 16/12 padding,
  // 8 gap, 2pt left border, no radius.
  card: {
    width: '100%',
    minHeight: CARD_MIN_HEIGHT,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderLeftWidth: borderWidth.thick,
    justifyContent: 'center',
    gap: spacing.xs,
    overflow: 'hidden',
  },
  // Figma 7938:2851: icon + heading, 16 gap, centred.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.m,
  },
  headingRow: {
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: spacing.xs,
  },
  // Heading S (Cormorant) 24/28, paragraph-1, regular (not italic).
  heading: {
    textAlign: 'center',
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: fontSize['2xl'],
    color: palette.gold.DEFAULT,
  },
  // Body S Italic 16/24, paragraph-2.
  reflection: {
    alignSelf: 'stretch',
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
  },
});
