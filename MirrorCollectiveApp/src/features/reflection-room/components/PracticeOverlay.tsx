// @visual-qa reflection-room-mirror-moment
/**
 * The one shared practice overlay — Dev-Master "2 min practice" 7128:8861 /
 * 8871 / 8880. Figma wins over the V1.1 handoff here (Product, 2026-12-13):
 *
 *   ┌ frame: Bg/Surface-Overlay, 1pt Heading gold, r16, 12 pad, 16 gap ─┐
 *   │ ┌ card: gold gradient, r13, 16 pad, 8 gap, warm glow ─────────┐  │
 *   │ │ TWO MINUTE PRACTICE           Heading S 24/28 navy           │  │
 *   │ │ <action label>                Heading S 24/28 navy, underline│  │
 *   │ │ <steps, one line each>        Body S Italic 16/24 navy       │  │
 *   │ │                         family icon at 10% behind            │  │
 *   │ └──────────────────────────────────────────────────────────────┘  │
 *   │ DONE                                                              │
 *   └───────────────────────────────────────────────────────────────────┘
 *
 * Presentational: the screen owns the recommendation and the completion.
 * Done is a voluntary confirmation, never a timer gate, so there is no
 * countdown. DONE is the only visible control (no ×, no helpful question).
 * Leaving without completing is invisible, as in Figma: a tap on the scrim
 * outside the card, the VoiceOver escape gesture, or Android back. While the
 * completion saves every way out is blocked (back is still consumed).
 *
 * Step text is shown verbatim (e.g. "Inhale 4 -- Hold 4"); screen readers
 * hear "--" as a comma.
 */

import React, { useCallback, useEffect } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SvgXml } from 'react-native-svg';

import Button from '@components/Button';
import {
  borderWidth,
  fontFamily,
  fontSize,
  lineHeight,
  modalColors,
  moderateScale,
  palette,
  radius,
  spacing,
} from '@theme';

import { MIRROR_MOMENT } from '../copy/strings';
import type { LoopFamily, PracticeV11 } from '../v11/types';

import { loopIconXml } from './loopIcons';

export interface PracticeOverlayProps {
  family: LoopFamily;
  practice: PracticeV11;
  /** The option the user chose (its action_label); the overlay's title. */
  actionLabel: string | null;
  saving: boolean;
  /** The last completion attempt failed; Done retries it. */
  failed: boolean;
  onDone: () => void;
  /** Leave without completing (scrim, escape gesture, Android back). */
  onClose: () => void;
}

/**
 * The overlay title: the chosen option's action label in title case
 * (every word capitalised), or the catalog title if the label is missing.
 */
export function practiceTitle(
  actionLabel: string | null,
  catalogTitle: string,
): string {
  const label = actionLabel?.trim() ?? '';
  if (label === '') return catalogTitle;
  return label
    .toLowerCase()
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Screen readers read Figma's "--" separator as a pause (a comma). */
export function stepAccessibilityLabel(step: string): string {
  return step.replace(/\s*--\s*/g, ', ');
}

const CARD_GRADIENT = [palette.gold.glow, palette.gold.amber];

const PracticeOverlay: React.FC<PracticeOverlayProps> = ({
  family,
  practice,
  actionLabel,
  saving,
  failed,
  onDone,
  onClose,
}) => {
  const cancel = useCallback(() => {
    if (!saving) onClose();
  }, [onClose, saving]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel();
      return true;
    });
    return () => sub.remove();
  }, [cancel]);

  return (
    <View
      style={styles.scrim}
      accessibilityViewIsModal
      onAccessibilityEscape={cancel}
      testID="rr-practice"
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Behind the card: a tap outside it leaves the practice. Hidden
            from screen readers, which use the escape gesture instead. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={cancel}
          accessible={false}
          importantForAccessibility="no"
          testID="rr-practice-scrim"
        />
        <View style={styles.frame}>
          <PracticeCard
            family={family}
            practice={practice}
            title={practiceTitle(actionLabel, practice.title)}
          />

          {failed && !saving && (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {MIRROR_MOMENT.completeFailed}
            </Text>
          )}

          <Button
            variant="primary"
            size="L"
            title={saving ? MIRROR_MOMENT.saving : MIRROR_MOMENT.done}
            accessibilityLabel="Done"
            disabled={saving}
            onPress={onDone}
            testID="rr-practice-done"
          />
        </View>
      </ScrollView>
    </View>
  );
};

export default PracticeOverlay;

// ---------------------------------------------------------------------------

interface PracticeCardProps {
  family: LoopFamily;
  practice: PracticeV11;
  title: string;
}

const PracticeCard: React.FC<PracticeCardProps> = ({
  family,
  practice,
  title,
}) => (
  <View style={styles.cardGlow}>
    <View style={styles.card}>
      <LinearGradient
        colors={CARD_GRADIENT}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View
        style={styles.icon}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <SvgXml
          xml={loopIconXml(family)}
          width={ICON_SIZE}
          height={ICON_SIZE}
        />
      </View>
      {/* One line as in Figma; on a 375pt phone it shrinks slightly. */}
      <Text
        style={styles.heading}
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={HEADER_MIN_SCALE}
      >
        {MIRROR_MOMENT.practiceHeader}
      </Text>
      <Text style={[styles.heading, styles.title]}>{title}</Text>
      <View style={styles.steps}>
        {practice.steps.map((step, i) => (
          <Text
            key={`${i}-${step}`}
            style={styles.step}
            accessibilityLabel={stepAccessibilityLabel(step)}
          >
            {step}
          </Text>
        ))}
      </View>
    </View>
  </View>
);

// ---------------------------------------------------------------------------

const FRAME_WIDTH = moderateScale(329);
const ICON_SIZE = moderateScale(120);
const ICON_OPACITY = 0.1;
/** The one-line header may shrink a little on narrow phones, never to a few points (pitfall P9). */
const HEADER_MIN_SCALE = 0.85;

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: modalColors.backdrop,
    zIndex: 50,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
  },
  // Figma 7128:8861: Bg/Surface-Overlay over a 60 background blur, 1pt
  // #c59d5f, r16, 12 pad, 16 gap. RN has no backdrop blur here, so the
  // modal card fill stands in for blur + overlay (accepted difference).
  frame: {
    width: FRAME_WIDTH,
    backgroundColor: modalColors.card,
    borderWidth: borderWidth.regular,
    borderColor: palette.gold.dark,
    borderRadius: radius.m,
    padding: spacing.s,
    gap: spacing.m,
    alignItems: 'center',
  },
  // Figma 7128:8862: drop shadow #f2e2b1 @ 30%, blur 15.
  cardGlow: {
    alignSelf: 'stretch',
    borderRadius: 13,
    shadowColor: palette.gold.DEFAULT,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 6,
  },
  card: {
    borderRadius: 13,
    padding: spacing.m,
    gap: spacing.xs,
    alignItems: 'center',
    overflow: 'hidden',
  },
  icon: {
    position: 'absolute',
    right: spacing.xs,
    top: spacing.m,
    opacity: ICON_OPACITY,
  },
  heading: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: fontSize['2xl'],
    color: palette.navy.DEFAULT,
    textAlign: 'center',
  },
  // Figma 7128:8864 / 8874 underline the title (7128:8883 does not; the
  // main frame wins).
  title: { textDecorationLine: 'underline' },
  steps: { alignSelf: 'stretch', gap: 0 },
  step: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.navy.DEFAULT,
    textAlign: 'center',
  },
  error: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
});
