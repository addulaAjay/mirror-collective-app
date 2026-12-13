// @visual-qa reflection-room-mirror-moment
/**
 * Mirror Moment loading and message layouts — Dev-Master 7128:9225 (loading:
 * header, the four-arch tuning icons 7128:9561, "Please wait.") and 7128:8894 (error: header, body, CTA,
 * 40 gap). The no-evidence / stale / no-active messages reuse the error
 * layout with the Echo Signature copy (handoff V1.1 §14), as on Echo Map.
 * Neither has a title row, so each keeps its own screen-reader heading (and
 * loading a polite live region).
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

import { MIRROR_MOMENT } from '../copy/strings';

import TuningIcons from './TuningIcons';

export interface MomentLoadingBlockProps {
  body?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export const MomentLoadingBlock: React.FC<MomentLoadingBlockProps> = ({
  body = MIRROR_MOMENT.loadingBody,
  onRetry,
  retryLabel,
}) => (
  <View
    style={styles.block}
    accessibilityLiveRegion="polite"
    testID="rr-moment-loading"
  >
    <Text style={styles.header} accessibilityRole="header">
      {MIRROR_MOMENT.loadingHeader}
    </Text>
    <TuningIcons />
    <Text style={styles.body}>{body}</Text>
    {onRetry && retryLabel && (
      <Button variant="link" size="S" title={retryLabel} onPress={onRetry} />
    )}
  </View>
);

export interface MomentStateBlockProps {
  header: string;
  body: string;
  cta: string;
  ctaLabel: string;
  onPress: () => void;
}

export const MomentStateBlock: React.FC<MomentStateBlockProps> = ({
  header,
  body,
  cta,
  ctaLabel,
  onPress,
}) => (
  <View style={styles.block}>
    <Text style={styles.header} accessibilityRole="header">
      {header}
    </Text>
    <Text style={styles.body}>{body}</Text>
    <Button
      variant="primary"
      size="L"
      title={cta}
      accessibilityLabel={ctaLabel}
      onPress={onPress}
    />
  </View>
);

const styles = StyleSheet.create({
  block: { alignItems: 'center', gap: spacing.xxxl },
  // Heading M 28/32, paragraph-1, glow.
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
