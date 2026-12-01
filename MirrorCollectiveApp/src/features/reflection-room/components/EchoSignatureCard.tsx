/**
 * Reusable Echo Signature card.
 *
 * One per top-3 loop, per UI handoff §4.1 + §12.8 + Figma node 7128-6439
 * (nodes 7938:2850 / 7938:2858 / 7938:2867 — the tone-coloured cards).
 *
 * Card layout (matches Figma):
 *   ┃ [icon]  LOOP_NAME - Tone
 *   ┃         reflection line (italic)
 *
 * The left edge carries a 2px tone-coloured accent border (rising = gold,
 * steady = lavender, softening = aqua). The card fill is a vertical
 * transparent-white glass gradient. Fixed height (120px) with the content
 * vertically centred, matching the Figma frame.
 *
 * Tapping the card invokes `onPress`, which navigates to the practice
 * overlay (UI handoff §4.2) with `surface = "echo_signature"` and the
 * card's loop_id + tone_state.
 *
 * The component is a pure presentational unit — it never reads state
 * from a context. The parent passes a fully-resolved `LoopState`.
 */

import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type AccessibilityRole,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SvgXml } from 'react-native-svg';

import { ECHO_SIGNATURE_GLYPHS } from '@assets/reflection-room-glyphs/ReflectionRoomGlyphs';
import {
  borderWidth,
  fontFamily,
  fontSize,
  glassGradient,
  lineHeight,
  palette,
  spacing,
  verticalScale,
} from '@theme';

import type { LoopState } from '../api/types';
import {
  displayLoopUpper,
  toneSignatureLabel,
} from '../copy/strings';

import { loopIconXml } from './loopIcons';
import { toneColor } from './toneColors';

interface EchoSignatureCardProps {
  loop: LoopState;
  onPress: (loop: LoopState) => void;
}

const ICON_SIZE = 40;
const CARD_HEIGHT = verticalScale(120);
const ROLE: AccessibilityRole = 'button';

const EchoSignatureCard: React.FC<EchoSignatureCardProps> = ({
  loop,
  onPress,
}) => {
  const upper = displayLoopUpper(loop.loop_id);
  const tone = toneSignatureLabel(loop.tone_state); // e.g. "- Rising"
  const reflection = loop.reflection_line ?? '';
  const glyph = ECHO_SIGNATURE_GLYPHS[loop.loop_id] ?? {
    xml: loopIconXml(loop.loop_id),
    width: ICON_SIZE,
    height: ICON_SIZE,
  };

  return (
    <Pressable
      onPress={() => onPress(loop)}
      accessibilityRole={ROLE}
      accessibilityLabel={`Try a 2-min practice for ${upper}, ${tone}`}
      accessibilityHint={reflection}
      style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={[glassGradient.echoSecondary.start, glassGradient.echoSecondary.end]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.card, { borderLeftColor: toneColor(loop.tone_state) }]}
      >
        {/* Frame 602: icon + "NAME - Tone", centered, gap 16 */}
        <View style={styles.row}>
          <View style={[styles.iconContainer, { width: glyph.width }]}>
            <SvgXml xml={glyph.xml} width={glyph.width} height={glyph.height} />
          </View>
          {/* Frame 619: Heading S name + tone, gap 8 */}
          <View style={styles.heading}>
            <Text style={styles.headingText}>{upper}</Text>
            <Text style={styles.headingText}>{tone}</Text>
          </View>
        </View>
        {reflection !== '' && (
          <Text style={styles.reflection} numberOfLines={2}>
            {reflection}
          </Text>
        )}
      </LinearGradient>
    </Pressable>
  );
};

export default EchoSignatureCard;

const styles = StyleSheet.create({
  pressable: {
    width: '100%',
  },
  pressed: { opacity: 0.7 },
  // Figma card (7938:2850): 329 × 120, transparent-white gradient, 2px
  // tone-coloured left border only, square corners, 12/16 padding, gap 8.
  card: {
    width: '100%',
    height: CARD_HEIGHT,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderLeftWidth: borderWidth.thick,
    justifyContent: 'center',
    gap: spacing.xs,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.m,
  },
  iconContainer: {
    height: ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: spacing.xs,
  },
  // Heading S (Cormorant): XL 24 / 2XL 28, paragraph-1.
  headingText: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: fontSize['2xl'],
    color: palette.gold.DEFAULT,
  },
  // Body S Italic: 16 / 24, paragraph-2, full width, left-aligned.
  reflection: {
    alignSelf: 'stretch',
    fontFamily: fontFamily.bodyItalic,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
  },
});
