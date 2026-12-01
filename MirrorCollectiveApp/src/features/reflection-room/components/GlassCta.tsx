/**
 * Reflection Room glass text button — Figma "Component 4/5/6" instances of the
 * MC text-button (e.g. START, NEXT, VIEW ECHO SIGNATURE, OPEN ECHO MAP,
 * CONTINUE, TRY AGAIN) on page 7128:1706 "Reflection Room V1".
 *
 * Spec (from get_design_context):
 *   - Fill: "Transparent White Gradient" — top→bottom #FDFDF9 1% → 0%
 *   - Border: 0.5px Border/Subtle (#A3B3CC)
 *   - Radius: Radius/S (12) on three corners, Radius/M (16) top-right.
 *     `shape="pill"` uses Radius/M on all four corners (START, node 7128:3830).
 *   - Padding: Spacing/S (12) vertical, Spacing/M (16) horizontal → 52px tall
 *   - Label: Heading S (Cormorant 24 / 28), Text/Paragraph-1, no tracking
 *   - Label glow: `glow="warm"` → #E5D6B0·50% blur 9 (most CTAs);
 *     `glow="selected"` → "Text Button Selected" #F2E2B1·25% blur 15.
 */

import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import {
  borderWidth,
  fontFamily,
  fontSize,
  glassGradient,
  palette,
  radius,
  spacing,
  textShadow,
} from '@theme';

export interface GlassCtaProps {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  glow?: 'warm' | 'selected';
  shape?: 'tab' | 'pill';
  /** Stretch to the parent width (Figma `w-full` instances). */
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const GlassCta: React.FC<GlassCtaProps> = ({
  label,
  onPress,
  accessibilityLabel,
  disabled = false,
  glow = 'warm',
  shape = 'tab',
  fullWidth = false,
  style,
  testID,
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel ?? label}
    accessibilityState={{ disabled }}
    testID={testID}
    style={({ pressed }) => [
      fullWidth ? styles.wrapFull : styles.wrap,
      pressed && styles.pressed,
      style,
    ]}
  >
    <LinearGradient
      colors={[glassGradient.echoSecondary.start, glassGradient.echoSecondary.end]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[
        styles.button,
        shape === 'pill' ? styles.pill : styles.tab,
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.label,
          glow === 'selected' ? styles.glowSelected : styles.glowWarm,
        ]}
      >
        {label}
      </Text>
    </LinearGradient>
  </Pressable>
);

export default GlassCta;

const styles = StyleSheet.create({
  wrap: { alignSelf: 'center' },
  wrapFull: { alignSelf: 'stretch' },
  pressed: { opacity: 0.7 },
  button: {
    paddingVertical: spacing.s,
    paddingHorizontal: spacing.m,
    borderWidth: borderWidth.thin,
    borderColor: palette.navy.light,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  tab: {
    borderTopLeftRadius: radius.s,
    borderBottomLeftRadius: radius.s,
    borderBottomRightRadius: radius.s,
    borderTopRightRadius: radius.m,
  },
  pill: {
    borderRadius: radius.m,
  },
  disabled: { opacity: 0.5 },
  label: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: fontSize['2xl'],
    color: palette.gold.DEFAULT,
    textAlign: 'center',
  },
  glowWarm: {
    textShadowColor: textShadow.warmGlow.color,
    textShadowOffset: textShadow.warmGlow.offset,
    textShadowRadius: textShadow.warmGlow.radius,
  },
  glowSelected: {
    textShadowColor: textShadow.buttonSelected.color,
    textShadowOffset: textShadow.buttonSelected.offset,
    textShadowRadius: textShadow.buttonSelected.radius,
  },
});
