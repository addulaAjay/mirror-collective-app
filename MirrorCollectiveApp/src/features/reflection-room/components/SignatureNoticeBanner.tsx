// @visual-qa reflection-room-echo-signature
// Also shown on Echo Map (docs/visual-qa/reflection-room-echo-map.md).
/**
 * Freshness notice over a kept Echo Signature snapshot (handoff V1.1 §14):
 * extraction pending, extraction failed, the latest refresh failed, or the
 * device is offline. It states that what is shown is not newly analysed,
 * with the evidence time, and offers Retry. A stale snapshot gets only its
 * "Last updated …" time: nothing to retry until a new reflection arrives. A pending analysis is also re-polled by the screen
 * (usePendingAnalysisPoll); Retry covers the time after polling stops. No Figma frame yet (designer list
 * in docs/visual-qa/reflection-room-echo-signature.md).
 */

import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import Button from '@components/Button';
import { fontFamily, fontSize, lineHeight, palette, spacing } from '@theme';

import { ECHO_SIGNATURE } from '../copy/strings';
import type { SignatureNotice } from '../v11/signatureView';

export interface SignatureNoticeBannerProps {
  notice: SignatureNotice;
  onRetry: () => void;
  /** Screen-specific "couldn't refresh" line; defaults to the Signature's. */
  refreshFailedMessage?: string;
}

type RetryNoticeKind = Exclude<SignatureNotice['kind'], 'stale'>;

const MESSAGE: Readonly<Record<RetryNoticeKind, string>> = {
  analysis_pending: ECHO_SIGNATURE.analysisPending,
  analysis_error: ECHO_SIGNATURE.analysisError,
  refresh_failed: ECHO_SIGNATURE.refreshFailed,
  offline: ECHO_SIGNATURE.offline,
};

/** "Sep 28, 12:00 PM" in the device locale; null for a missing/bad time. */
export function formatAsOf(iso: string | null): string | null {
  if (iso === null) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const SignatureNoticeBanner: React.FC<SignatureNoticeBannerProps> = ({
  notice,
  onRetry,
  refreshFailedMessage = ECHO_SIGNATURE.refreshFailed,
}) => {
  const asOf = formatAsOf(notice.asOf);
  if (notice.kind === 'stale') {
    return asOf === null ? null : (
      <View style={styles.banner} testID="rr-last-updated">
        <Text
          style={styles.asOf}
        >{`${ECHO_SIGNATURE.lastUpdatedPrefix} ${asOf}.`}</Text>
      </View>
    );
  }
  const message =
    notice.kind === 'refresh_failed'
      ? refreshFailedMessage
      : MESSAGE[notice.kind];
  const pending = notice.kind === 'analysis_pending';
  return (
    <View style={styles.banner} accessibilityLiveRegion="polite">
      <View style={styles.row}>
        {pending && (
          <ActivityIndicator size="small" color={palette.gold.DEFAULT} />
        )}
        <Text style={styles.message}>{message}</Text>
      </View>
      {asOf !== null && (
        <Text
          style={styles.asOf}
        >{`${ECHO_SIGNATURE.asOfPrefix} ${asOf}.`}</Text>
      )}
      <Button
        variant="link"
        size="S"
        title={ECHO_SIGNATURE.retry}
        onPress={onRetry}
        testID="rr-signature-retry"
      />
    </View>
  );
};

export default SignatureNoticeBanner;

const styles = StyleSheet.create({
  banner: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  // Body S 16/24, paragraph-1 so it reads as a status, not a pattern line.
  message: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
  },
  asOf: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
});
