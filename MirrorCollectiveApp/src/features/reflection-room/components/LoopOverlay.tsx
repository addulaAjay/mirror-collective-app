// @visual-qa reflection-room-echo-map
/**
 * Echo Map detail overlay (rr-1.1) — Dev-Master 7744:2750 ("Frame 592").
 *
 *   Family                       Heading M 28/32
 *   Trend | Building history     Heading XS Italic 20/24
 *   ┌ reflection line ┐          Body S 16/24 in a translucent-white box
 *   HIGH INTENSITY               Heading XS Italic 20/24
 *   click anywhere to continue   Body XS Italic 14/20
 *
 * The one reusable detail overlay of handoff V1.1 §9: the reflection line is
 * the snapshot's, the same line the Signature card shows. A null trend reads
 * "Building history", never a coerced trend. Tapping anywhere dismisses.
 *
 * Modal for assistive tech (§14): the scrim is accessibilityViewIsModal on
 * iOS (the screen also hides its content from TalkBack while this is open),
 * and the Android back button closes the overlay instead of the screen.
 */

import React, { useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import {
  borderWidth,
  fontFamily,
  fontSize,
  glassGradient,
  lineHeight,
  modalColors,
  moderateScale,
  palette,
  radius,
  spacing,
} from '@theme';

import {
  displayLoopName,
  ECHO_MAP,
  intensityMapLabel,
  trendMapLabel,
} from '../copy/strings';
import type { LoopV11 } from '../v11/types';

export interface LoopOverlayProps {
  loop: LoopV11;
  onDismiss: () => void;
}

/** "Grief, Softening, high intensity. <line> Tap anywhere to continue." */
export function loopDetailLabel(loop: LoopV11): string {
  return `${displayLoopName(loop.loop_family)}, ${trendMapLabel(
    loop.trend_state,
  )}, ${loop.intensity_label} intensity. ${
    loop.reflection_line
  } Tap anywhere to continue.`;
}

/** Android back closes the overlay (and is consumed) while it is open. */
function useBackToDismiss(onDismiss: () => void): void {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss();
      return true;
    });
    return () => sub.remove();
  }, [onDismiss]);
}

const LoopOverlay: React.FC<LoopOverlayProps> = ({ loop, onDismiss }) => {
  useBackToDismiss(onDismiss);
  return (
    <Pressable
      style={styles.scrim}
      onPress={onDismiss}
      accessibilityRole="button"
      accessibilityLabel={loopDetailLabel(loop)}
      accessibilityViewIsModal
      testID="rr-map-detail"
    >
      <View style={styles.card}>
        <Text style={styles.family}>{displayLoopName(loop.loop_family)}</Text>
        <Text style={styles.italicHeading}>
          {trendMapLabel(loop.trend_state)}
        </Text>
        <View style={styles.lineBox}>
          <LinearGradient
            colors={[
              glassGradient.echoPrimary.start,
              glassGradient.echoPrimary.end,
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <Text style={styles.line}>{loop.reflection_line}</Text>
        </View>
        <Text style={styles.italicHeading}>
          {intensityMapLabel(loop.intensity_label)}
        </Text>
        <Text style={styles.hint}>{ECHO_MAP.tapOverlayContinue}</Text>
      </View>
    </Pressable>
  );
};

export default LoopOverlay;

/** Figma: 217 wide; the line box is 144 tall (min, so long lines never clip). */
const CARD_WIDTH = moderateScale(217);
const LINE_BOX_MIN_HEIGHT = moderateScale(144);

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: modalColors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 50,
  },
  // Bg/Inverse-2 #1a2238, 0.25 Border/Inverse-2, radius m, 16/12, gap 8.
  card: {
    width: CARD_WIDTH,
    backgroundColor: palette.navy.DEFAULT,
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.light,
    borderRadius: radius.m,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    gap: spacing.xs,
    alignItems: 'center',
  },
  family: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  italicHeading: {
    fontFamily: fontFamily.headingItalic,
    fontStyle: 'italic',
    fontSize: fontSize.l,
    lineHeight: fontSize.xl,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  // Translucent White Gradient, 0.25 Border/Subtle, radius 8, 16/12.
  lineBox: {
    alignSelf: 'stretch',
    minHeight: LINE_BOX_MIN_HEIGHT,
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.light,
    borderRadius: radius.xs,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  line: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  hint: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
});
