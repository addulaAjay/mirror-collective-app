// @visual-qa mirror-pledge-v2
/**
 * Vote confirm overlay — Figma Component 8 / Closed state (8162:2417),
 * opened as a prototype OVERLAY from VOTE FOR THIS CAUSE on All Causes.
 *
 * Frosted card 318 wide: background blur 60, 0.25 #9baac2 border, radius
 * 16, padding 12/16, gap 24, shadow black 25% blur 12 y1. Header: cause
 * icon + name (Cormorant Medium 20/24). Question Inter Italic 16/24. CONFIRM
 * and BACK (Buttons S, gap 16). Footnote Inter 14/20.
 *
 * While the vote is being sent both buttons are disabled and the backdrop
 * does not dismiss, so a vote cannot be sent twice or abandoned mid-flight.
 */

import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import BlurSurface from '@components/_internal/BlurSurface';
import Button from '@components/Button';
import CauseIcon from '@components/CauseIcon';
import {
  borderWidth,
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  moderateScale,
  palette,
  radius,
  scale,
  spacing,
  verticalScale,
} from '@theme';

import { pledgeCauseIcon } from '../causeIcon';
import { VOTE_COPY } from '../copy';

const CARD_WIDTH = 318;
const ICON_SIZE = 28;
const NAME_LINE_HEIGHT = 24;
const SHADOW_RADIUS = 12;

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
  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismiss}
          accessibilityLabel={VOTE_COPY.back}
          testID="pledge-confirm-backdrop"
        />
        <View style={styles.card} testID="pledge-confirm-overlay">
          <BlurSurface />
          <View style={styles.header}>
            {icon && <CauseIcon type={icon} size={scale(ICON_SIZE)} />}
            <Text style={styles.name} testID="pledge-confirm-cause">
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
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create<{
  backdrop: ViewStyle;
  card: ViewStyle;
  header: ViewStyle;
  name: TextStyle;
  question: TextStyle;
  actions: ViewStyle;
  footnote: TextStyle;
}>({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.neutral.overlayHeavy,
    paddingHorizontal: scale(spacing.xl),
  },
  card: {
    width: '100%',
    maxWidth: scale(CARD_WIDTH),
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.muted,
    borderRadius: radius.m,
    paddingVertical: verticalScale(spacing.s),
    paddingHorizontal: scale(spacing.m),
    gap: verticalScale(spacing.xl),
    shadowColor: palette.neutral.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: SHADOW_RADIUS / 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scale(spacing.m),
  },
  // Heading XS Medium (Cormorant) 20/24, uppercase like Figma
  name: {
    flexShrink: 1,
    fontFamily: fontFamily.headingMedium,
    fontWeight: fontWeight.medium,
    fontSize: moderateScale(fontSize.l),
    lineHeight: NAME_LINE_HEIGHT,
    color: palette.gold.subtlest,
    textTransform: 'uppercase',
  },
  // Body S Italic 16/24
  question: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: scale(spacing.m),
  },
  // Body XS 14/20
  footnote: {
    fontFamily: fontFamily.body,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.xs),
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
});
