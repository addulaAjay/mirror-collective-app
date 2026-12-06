// @visual-qa reflection-room-mirror-moment
/**
 * The one shared practice overlay (handoff V1.1 §9, §12) — Dev-Master
 * "2 min practice" (7128:8861):
 *
 *   ┌ frame: Bg/Surface-Overlay, 1pt Heading gold, r16, 12 pad, 16 gap ─┐
 *   │ ┌ card: gold gradient, r13, 16 pad, 8 gap, warm glow ─────────┐  │
 *   │ │ YOUR PRACTICE                 Heading S 24/28 navy           │  │
 *   │ │ <practice title>              Heading S 24/28 navy           │  │
 *   │ │ <steps, one line each>        Body S Italic 16/24 navy       │  │
 *   │ │                         family icon at 10% behind            │  │
 *   │ └──────────────────────────────────────────────────────────────┘  │
 *   │ Was this helpful? Yes · Not really (optional)                     │
 *   │ DONE                                                              │
 *   └───────────────────────────────────────────────────────────────────┘
 *
 * Presentational: the screen owns the recommendation and the completion.
 * Done is a voluntary confirmation, never a timer gate (§12), so there is no
 * countdown. Close (×, Android back) leaves without completing. Helpful is
 * optional and sent with the completion. While saving, Done, Helpful and
 * Close are disabled (Close is dimmed, so the lock is visible); after a failed save Helpful stays locked, because the retry
 * resends the request the user first confirmed.
 *
 * Figma differences (handoff wins): the header makes no "two minute" claim
 * (§12 durations are estimates), the title is the practice title, and Close
 * and Helpful have no Figma frame yet.
 */

import React, { useEffect } from 'react';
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
  textShadow,
} from '@theme';

import { MIRROR_MOMENT } from '../copy/strings';
import type { LoopFamily, PracticeV11 } from '../v11/types';

import { loopIconXml } from './loopIcons';

export interface PracticeOverlayProps {
  family: LoopFamily;
  practice: PracticeV11;
  helpful: boolean | null;
  onHelpful: (value: boolean | null) => void;
  saving: boolean;
  /** The last completion attempt failed; Done retries it. */
  failed: boolean;
  onDone: () => void;
  onClose: () => void;
}

/** "About 90 seconds" / "About 1 minute" — catalog estimates (§12). */
export function durationLabel(sec: number): string {
  if (sec > 0 && sec % 60 === 0) {
    const min = sec / 60;
    return `About ${min} minute${min === 1 ? '' : 's'}`;
  }
  return `About ${sec} seconds`;
}

const CARD_GRADIENT = [palette.gold.glow, palette.gold.amber];

const PracticeOverlay: React.FC<PracticeOverlayProps> = ({
  family,
  practice,
  helpful,
  onHelpful,
  saving,
  failed,
  onDone,
  onClose,
}) => {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  return (
    <View style={styles.scrim} accessibilityViewIsModal testID="rr-practice">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.frame}>
          <Pressable
            onPress={() => {
              if (!saving) onClose();
            }}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel={MIRROR_MOMENT.closePractice}
            accessibilityState={{ disabled: saving }}
            hitSlop={12}
            style={[styles.close, saving && styles.closeDisabled]}
            testID="rr-practice-close"
          >
            <Text style={styles.closeGlyph} allowFontScaling={false}>
              ×
            </Text>
          </Pressable>

          <PracticeCard family={family} practice={practice} />

          <HelpfulControl
            value={helpful}
            disabled={saving || failed}
            onChange={onHelpful}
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

const PracticeCard: React.FC<{ family: LoopFamily; practice: PracticeV11 }> = ({
  family,
  practice,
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
      <Text style={styles.heading} accessibilityRole="header">
        {MIRROR_MOMENT.practiceHeader}
      </Text>
      <Text style={styles.heading}>{practice.title}</Text>
      <Text style={styles.duration}>
        {durationLabel(practice.duration_sec)}
      </Text>
      <View style={styles.steps}>
        {practice.steps.map((step, i) => (
          <Text key={`${i}-${step}`} style={styles.step}>
            {step}
          </Text>
        ))}
      </View>
    </View>
  </View>
);

interface HelpfulControlProps {
  value: boolean | null;
  disabled: boolean;
  onChange: (value: boolean | null) => void;
}

/** Optional; tapping the chosen answer again clears it (null). */
const HelpfulControl: React.FC<HelpfulControlProps> = ({
  value,
  disabled,
  onChange,
}) => {
  const option = (label: string, v: boolean) => {
    const selected = value === v;
    return (
      <Pressable
        onPress={() => {
          if (!disabled) onChange(selected ? null : v);
        }}
        disabled={disabled}
        accessibilityRole="radio"
        accessibilityLabel={label}
        accessibilityState={{ selected, disabled }}
        testID={`rr-practice-helpful-${v ? 'yes' : 'no'}`}
        style={[styles.chip, selected && styles.chipSelected]}
      >
        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
          {label}
        </Text>
      </Pressable>
    );
  };
  return (
    <View style={styles.helpful} accessibilityRole="radiogroup">
      <Text style={styles.helpfulQuestion}>
        {MIRROR_MOMENT.helpfulQuestion}
      </Text>
      <View style={styles.helpfulRow}>
        {option(MIRROR_MOMENT.helpfulYes, true)}
        {option(MIRROR_MOMENT.helpfulNo, false)}
      </View>
    </View>
  );
};

// ---------------------------------------------------------------------------

const FRAME_WIDTH = moderateScale(329);
const ICON_SIZE = moderateScale(120);
const ICON_OPACITY = 0.1;
/** Close is locked while a completion is saving (it cannot be abandoned). */
const CLOSE_DISABLED_OPACITY = 0.4;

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
  close: {
    alignSelf: 'flex-end',
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: -spacing.xs,
  },
  closeDisabled: { opacity: CLOSE_DISABLED_OPACITY },
  closeGlyph: {
    color: palette.gold.DEFAULT,
    fontSize: fontSize.xl,
    lineHeight: fontSize['2xl'],
    fontFamily: fontFamily.body,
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
  duration: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.navy.DEFAULT,
    textAlign: 'center',
  },
  steps: { alignSelf: 'stretch', gap: 0 },
  step: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.navy.DEFAULT,
    textAlign: 'center',
  },
  helpful: { alignItems: 'center', gap: spacing.xs },
  helpfulQuestion: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  helpfulRow: { flexDirection: 'row', gap: spacing.s },
  chip: {
    paddingVertical: spacing.xxs,
    paddingHorizontal: spacing.s,
    borderRadius: radius.s,
    borderWidth: borderWidth.thin,
    borderColor: palette.navy.light,
  },
  chipSelected: {
    borderColor: palette.gold.DEFAULT,
    backgroundColor: palette.surface.active,
  },
  chipText: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.navy.light,
  },
  chipTextSelected: {
    color: palette.gold.DEFAULT,
    textShadowColor: textShadow.warmGlow.color,
    textShadowOffset: textShadow.warmGlow.offset,
    textShadowRadius: textShadow.warmGlow.radius,
  },
  error: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
});
