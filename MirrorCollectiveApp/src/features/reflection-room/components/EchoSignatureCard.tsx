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

import {
  BUILDING_HISTORY,
  displayLoopName,
  displayLoopUpper,
  toneMapLabel,
  trendSignatureLabel,
} from '../copy/strings';
import type { LoopV11 } from '../v11/types';

import { loopIconXml } from './loopIcons';
import { trendColor } from './trendColors';

export interface EchoSignatureCardProps {
  loop: LoopV11;
}

/** Figma: icon slot 40pt tall. */
const ICON_SLOT = moderateScale(40);
/**
 * The shared loop SVGs draw the glyph at ~60% of a 100-unit box (the rest is
 * glow room), so they render at 64 to give the 40pt glyph Figma shows.
 */
const ICON_RENDER = moderateScale(64);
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
      <View style={styles.iconSlot}>
        <View style={styles.iconRender}>
          <SvgXml
            xml={loopIconXml(loop.loop_family)}
            width={ICON_RENDER}
            height={ICON_RENDER}
          />
        </View>
      </View>
      <Text style={styles.heading}>
        <Text>{displayLoopUpper(loop.loop_family)}</Text>
        <Text> </Text>
        <Text>{trendSignatureLabel(loop.trend_state)}</Text>
      </Text>
    </View>
    <Text style={styles.reflection}>{loop.reflection_line}</Text>
  </View>
);

export default EchoSignatureCard;

const ICON_OFFSET = (ICON_SLOT - ICON_RENDER) / 2;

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
  iconSlot: {
    width: ICON_SLOT,
    height: ICON_SLOT,
  },
  iconRender: {
    position: 'absolute',
    left: ICON_OFFSET,
    top: ICON_OFFSET,
    width: ICON_RENDER,
    height: ICON_RENDER,
  },
  // Heading S (Cormorant) 24/28, paragraph-1, regular (not italic).
  heading: {
    flexShrink: 1,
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
