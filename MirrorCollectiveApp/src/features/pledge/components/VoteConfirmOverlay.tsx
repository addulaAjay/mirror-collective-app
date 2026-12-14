// @visual-qa mirror-pledge-v2
/**
 * Vote confirm overlay — Figma Component 8 / Closed state (8162:2417),
 * opened as a prototype OVERLAY from VOTE FOR THIS CAUSE on All Causes.
 *
 * Built like the app's other popups (Reflection Room InfoOverlay /
 * LandingInfoOverlay) so it reads as the same family:
 *   - backdrop: the screen behind is frosted with the shared `BlurSurface`
 *     and tinted navy (`modalColors.navyDeep60`; falls back to the RR
 *     `modalColors.backdrop` when Reduce Transparency is on);
 *   - card: `GlassCard` (solid navy card, Border/Subtle hairline), 329 wide,
 *     24 padding, radius 16, gap 24, gold glow (15 blur, 3 spread, 30%);
 *   - type: cause name Heading S (Cormorant 24/28, Paragraph-1, glow) beside
 *     its icon; question Body S Italic 16/24 Paragraph-2; footnote Body XS
 *     Italic 14/20 Paragraph-1. CONFIRM and BACK are Buttons S, 16 apart.
 *
 * Figma's card (318, 12/16 padding, blur 60 over the screen) was drawn on a
 * component sheet with no backdrop; the shared popup surface replaces it
 * (user feedback 2026-12-13: "match the other screen designs").
 *
 * While the vote is being sent both buttons are disabled and the backdrop
 * does not dismiss, so a vote cannot be sent twice or abandoned mid-flight.
 */

import React from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import BlurSurface from '@components/_internal/BlurSurface';
import GlassCard from '@components/_internal/GlassCard';
import Button from '@components/Button';
import CauseIcon from '@components/CauseIcon';
import {
  borderWidth,
  fontFamily,
  fontSize,
  lineHeight,
  modalColors,
  palette,
  radius,
  scale,
  spacing,
  textShadow,
  theme,
} from '@theme';

import { pledgeCauseIcon } from '../causeIcon';
import { VOTE_COPY } from '../copy';

const CARD_WIDTH = 329; // the RR info card width
const SCREEN_GUTTER = spacing.xl;
const ICON_SIZE = 28;
// Full-screen backdrop blur: the MotifSelectionModal amount (lighter than
// card glass, so the screen still reads as frosted, not erased).
const BACKDROP_BLUR = 10;

export interface VoteConfirmCause {
  causeId: string;
  name: string;
}

interface VoteConfirmOverlayProps {
  cause: VoteConfirmCause | null;
  submitting: boolean;
  onConfirm: () => void;
  onBack: () => void;
}

export default function VoteConfirmOverlay({
  cause,
  submitting,
  onConfirm,
  onBack,
}: VoteConfirmOverlayProps): React.JSX.Element | null {
  if (!cause) return null;
  const icon = pledgeCauseIcon(cause.causeId);
  const dismiss = () => {
    if (!submitting) onBack();
  };
  const cardWidth = Math.min(
    CARD_WIDTH,
    Dimensions.get('window').width - SCREEN_GUTTER * 2,
  );
  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismiss}>
      <View
        style={styles.root}
        accessibilityViewIsModal
        onAccessibilityEscape={dismiss}
      >
        {/* The screen behind, frosted (the shared blur primitive). */}
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          testID="pledge-confirm-blur"
        >
          <BlurSurface
            amount={BACKDROP_BLUR}
            fallbackColor={modalColors.backdrop}
          />
        </View>
        {/* Tap-to-dismiss scrim: a SIBLING behind the card, never its
            ancestor (pitfall P10). Hidden from screen readers, which use
            BACK or the escape gesture. */}
        <Pressable
          style={styles.scrim}
          onPress={dismiss}
          accessible={false}
          importantForAccessibility="no"
          testID="pledge-confirm-backdrop"
        />
        <View style={{ width: cardWidth }} testID="pledge-confirm-overlay">
          <GlassCard
            padding={spacing.xl}
            borderRadius={radius.m}
            style={styles.card}
          >
            <View style={styles.header}>
              {icon && (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <CauseIcon type={icon} size={scale(ICON_SIZE)} />
                </View>
              )}
              <Text
                style={styles.name}
                accessibilityRole="header"
                testID="pledge-confirm-cause"
              >
                {cause.name}
              </Text>
            </View>
            <Text style={styles.question}>{VOTE_COPY.confirmQuestion}</Text>
            <View style={styles.actions}>
              <Button
                variant="primary"
                size="S"
                title={VOTE_COPY.confirm}
                onPress={onConfirm}
                disabled={submitting}
                testID="pledge-confirm-submit"
                leftIcon={
                  submitting ? (
                    <ActivityIndicator
                      size="small"
                      color={palette.gold.DEFAULT}
                    />
                  ) : undefined
                }
              />
              <Button
                variant="primary"
                size="S"
                title={VOTE_COPY.back}
                onPress={dismiss}
                disabled={submitting}
                testID="pledge-confirm-back"
              />
            </View>
            <Text style={styles.footnote}>{VOTE_COPY.oncePerCycle}</Text>
          </GlassCard>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create<{
  root: ViewStyle;
  scrim: ViewStyle;
  card: ViewStyle;
  header: ViewStyle;
  name: TextStyle;
  question: TextStyle;
  actions: ViewStyle;
  footnote: TextStyle;
}>({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Navy tint over the blur. The RR overlays use the 92% backdrop with no
  // blur; here the frosted screen should still read through (user feedback),
  // so the tint is the 60% step of the same navy.
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: modalColors.navyDeep60,
  },
  // Same card as InfoOverlay.
  card: {
    alignItems: 'center',
    gap: spacing.xl,
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.light, // Border/Subtle #a3b3cc
    // Figma "Background Blur" drop shadow: #F2E2B1 @ 30%, blur 15, spread 3.
    boxShadow: '0 0 15px 3px rgba(242, 226, 177, 0.30)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.m,
  },
  // Heading S (Cormorant) 24/28, Paragraph-1, glow — the RR popup heading
  // one step down so a cause name stays on one line beside its icon.
  name: {
    flexShrink: 1,
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: lineHeight.l,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    textTransform: 'uppercase',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  // Body S Italic 16/24, Paragraph-2.
  question: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.m,
  },
  // Body XS Italic 14/20, Paragraph-1 — the RR popup footer.
  footnote: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
  },
});
