// @visual-qa reflection-room-mirror-moment
/**
 * The one dynamic Mirror Moment button (handoff V1.1 §9, §10) — Dev-Master
 * "Component 9" (7128:8148): 240 wide, Radius/M, 0.5 Border/Subtle,
 * translucent-white gradient, warm glow, Heading S 24/28 gold uppercase.
 *
 * Tapping it opens that family's practice right away (Product 2026-12-17),
 * so it is announced as a button. The label is the snapshot's action_label
 * (§10); nothing is hard-coded here.
 *
 * Selected (the tapped option while its practice loads or its outcome shows):
 * Figma has no selected frame yet (designer list in the QA report). It gets
 * a 1pt Brand border and the stronger Glow Drop Shadow; unselected keeps
 * Figma's default look.
 *
 * Built here rather than with `Button` because `Button` has no selected
 * state for screen readers (§14 accessibility) and a different look.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import {
  borderWidth,
  fontFamily,
  fontSize,
  glassGradient,
  moderateScale,
  palette,
  radius,
  spacing,
  textShadow,
} from '@theme';

export interface MomentActionButtonProps {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  testID?: string;
}

const OPENS_PRACTICE_HINT = 'Opens the practice';

const GRADIENT = [
  glassGradient.echoPrimary.start,
  glassGradient.echoPrimary.end,
];

const MomentActionButton: React.FC<MomentActionButtonProps> = ({
  label,
  selected,
  disabled = false,
  onPress,
  testID,
}) => (
  <View
    style={[styles.glow, selected && styles.glowSelected]}
    testID={testID ? `glow-${testID}` : undefined}
  >
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={OPENS_PRACTICE_HINT}
      accessibilityState={{ selected, disabled }}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        selected && styles.buttonSelected,
        pressed && styles.pressed,
      ]}
    >
      <LinearGradient
        colors={GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>
        {label.toUpperCase()}
      </Text>
    </Pressable>
  </View>
);

export default MomentActionButton;

/**
 * Figma: 240 wide. A minimum, not a fixed width: real action labels vary in
 * length, and a fixed width made each long label auto-shrink on its own, so
 * one list showed three different type sizes. The options column
 * (Mirror Moment `options`) shrink-wraps to the widest option and stretches
 * every option to it; adjustsFontSizeToFit is only a last resort when a label
 * is wider than the screen.
 */
const BUTTON_MIN_WIDTH = moderateScale(240);

const styles = StyleSheet.create({
  // Figma: drop shadow #f2e2b1 @ 25%, blur 16. Shadow on a wrapper that does
  // not clip, so it shows outside the rounded button.
  glow: {
    minWidth: BUTTON_MIN_WIDTH,
    alignSelf: 'stretch',
    borderRadius: radius.m,
    shadowColor: palette.gold.DEFAULT,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  // Selected: Glow Drop Shadow (#f0d4a8, stronger), no Figma frame yet.
  glowSelected: {
    shadowColor: palette.gold.glow,
    shadowOpacity: 0.6,
    shadowRadius: 18,
    elevation: 10,
  },
  button: {
    minHeight: 52,
    paddingVertical: spacing.s,
    paddingHorizontal: spacing.m,
    borderRadius: radius.m,
    borderWidth: borderWidth.thin,
    borderColor: palette.navy.light,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  buttonSelected: {
    borderWidth: borderWidth.regular,
    borderColor: palette.gold.DEFAULT,
  },
  label: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: fontSize['2xl'],
    color: palette.gold.DEFAULT,
    letterSpacing: 0,
    textAlign: 'center',
    textShadowColor: textShadow.warmGlow.color,
    textShadowOffset: textShadow.warmGlow.offset,
    textShadowRadius: textShadow.warmGlow.radius,
  },
  pressed: { opacity: 0.8 },
});
