// @visual-qa reflection-room-global-states
/**
 * Private Mode mask (handoff V1.1 §14: "Mask specifics until Reveal").
 *
 * Stands in for the part of a screen that names the user's patterns
 * (Signature cards, Map orbits, Moment options). It says nothing about
 * which patterns exist. REVEAL shows them until the screen loses focus or
 * the app leaves the foreground (usePrivateReveal). No Figma frame yet
 * (designer list in docs/visual-qa/reflection-room-global-states.md).
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Button from '@components/Button';
import {
  fontFamily,
  fontSize,
  lineHeight,
  palette,
  spacing,
  textShadow,
} from '@theme';

import { PRIVATE_MODE } from '../copy/strings';

export interface PrivateModeMaskProps {
  onReveal: () => void;
}

const PrivateModeMask: React.FC<PrivateModeMaskProps> = ({ onReveal }) => (
  <View style={styles.block} testID="rr-private-mask">
    <Text style={styles.header} accessibilityRole="header">
      {PRIVATE_MODE.header}
    </Text>
    <Text style={styles.body}>{PRIVATE_MODE.body}</Text>
    <Button
      variant="primary"
      size="L"
      title={PRIVATE_MODE.reveal}
      accessibilityLabel={PRIVATE_MODE.revealLabel}
      onPress={onReveal}
      testID="rr-private-reveal"
    />
  </View>
);

export default PrivateModeMask;

const styles = StyleSheet.create({
  // Same rhythm as the screens' state blocks: header · body · CTA, 40 gap.
  block: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: spacing.xxxl,
    paddingVertical: spacing.xxxl,
  },
  // Heading M 28/32 with the heading glow.
  header: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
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
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
});
