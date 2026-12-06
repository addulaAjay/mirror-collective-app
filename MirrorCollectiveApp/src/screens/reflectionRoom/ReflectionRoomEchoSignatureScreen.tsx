// @visual-qa reflection-room-echo-signature
/**
 * Reflection Room — Echo Signature (rr-1.1). Dev-Master:
 *  - cards   7128:6439 — title row, subhead, 1–3 recognition cards, OPEN ECHO MAP
 *  - error   7128:6806 — RESULTS NOT AVAILABLE + TRY AGAIN
 *  - message 7128:7137 — layout for no evidence / stale / no active families
 *  - loading 7128:7468
 *
 * Reads the shared rr-1.1 snapshot store (one snapshot for Signature, Map and
 * Moment) and refreshes it on mount; a held snapshot stays on screen while
 * that refresh runs. What to show is decided by `signatureView` (handoff V1.1
 * §7, §9, §14). Cards show the backend's top three in its order; every
 * dynamic line comes from the snapshot. There is no practice CTA (§9).
 * While extraction is pending the snapshot is re-polled with bounded backoff
 * (usePendingAnalysisPoll); with no loops yet, pending shows the loading
 * layout and a failed analysis the error layout, never an empty result.
 * Offline keeps the last cards with an offline notice (or an offline error
 * with nothing loaded); stale shows its last-updated time; Private Mode masks
 * the cards until Reveal (§14, docs/visual-qa/reflection-room-global-states.md).
 */

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button';
import LogoHeader from '@components/LogoHeader';
import EchoSignatureCard from '@features/reflection-room/components/EchoSignatureCard';
import PrivateModeMask from '@features/reflection-room/components/PrivateModeMask';
import SignatureNoticeBanner from '@features/reflection-room/components/SignatureNoticeBanner';
import { ECHO_SIGNATURE } from '@features/reflection-room/copy/strings';
import { useRRSnapshot } from '@features/reflection-room/v11';
import {
  signatureView,
  type SignatureMessage,
  type SignatureNotice,
} from '@features/reflection-room/v11/signatureView';
import type { LoopV11 } from '@features/reflection-room/v11/types';
import { usePendingAnalysisPoll } from '@features/reflection-room/v11/usePendingAnalysisPoll';
import { useRoomPrivacy } from '@features/reflection-room/v11/usePrivateReveal';
import {
  fontFamily,
  fontSize,
  lineHeight,
  palette,
  scale,
  spacing,
  textShadow,
} from '@theme';
import type { RootStackParamList } from '@types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

/** Messages about the evidence itself; each offers Open Mirror Chat. */
type EvidenceMessage = Exclude<
  SignatureMessage,
  'analysis_pending' | 'analysis_error'
>;

const MESSAGE_COPY: Readonly<
  Record<EvidenceMessage, { header: string; body: string }>
> = {
  insufficient_evidence: {
    header: ECHO_SIGNATURE.noEvidenceHeader,
    body: ECHO_SIGNATURE.noEvidenceBody,
  },
  stale: { header: ECHO_SIGNATURE.staleHeader, body: ECHO_SIGNATURE.staleBody },
  no_active: {
    header: ECHO_SIGNATURE.noActiveHeader,
    body: ECHO_SIGNATURE.noActiveBody,
  },
};

const ReflectionRoomEchoSignatureScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { refresh, ...state } = useRRSnapshot({ refreshOnMount: true });
  const view = signatureView(state);
  const privacy = useRoomPrivacy('echo_signature');
  usePendingAnalysisPoll(
    state.snapshot?.analysis_status === 'pending',
    refresh,
  );

  // The store keeps its own error state; nothing else to do on failure here.
  const retry = useCallback(() => {
    refresh().catch(() => undefined);
  }, [refresh]);
  const openChat = () => navigation.navigate('MirrorChat');

  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <LogoHeader showHomeButton />
        {view.kind === 'cards' ? (
          <CardsState
            loops={view.loops}
            notice={view.notice}
            masked={privacy.masked}
            onReveal={privacy.reveal}
            onBack={() => navigation.goBack()}
            onRetry={retry}
            onOpenMap={() => navigation.navigate('ReflectionRoomEchoMap')}
          />
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.stateScroll,
              view.kind === 'loading' && styles.loadingScroll,
            ]}
            showsVerticalScrollIndicator={false}
          >
            {view.kind === 'loading' && <LoadingBlock />}
            {view.kind === 'message' && view.message === 'analysis_pending' && (
              <>
                {view.notice && (
                  <SignatureNoticeBanner notice={view.notice} onRetry={retry} />
                )}
                <LoadingBlock
                  body={ECHO_SIGNATURE.analysisPending}
                  onRetry={retry}
                />
              </>
            )}
            {view.kind === 'message' && view.message === 'analysis_error' && (
              <StateBlock
                header={ECHO_SIGNATURE.errorHeader}
                body={ECHO_SIGNATURE.analysisError}
                cta={ECHO_SIGNATURE.tryAgain}
                ctaLabel="Try again"
                onPress={retry}
              />
            )}
            {view.kind === 'error' && (
              <StateBlock
                header={ECHO_SIGNATURE.errorHeader}
                body={
                  view.offline
                    ? ECHO_SIGNATURE.offlineBody
                    : ECHO_SIGNATURE.errorBody
                }
                cta={ECHO_SIGNATURE.tryAgain}
                ctaLabel="Try again"
                onPress={retry}
              />
            )}
            {view.kind === 'message' && isEvidenceMessage(view.message) && (
              <>
                {view.notice && view.notice.kind !== 'stale' && (
                  <SignatureNoticeBanner notice={view.notice} onRetry={retry} />
                )}
                <StateBlock
                  {...MESSAGE_COPY[view.message]}
                  cta={ECHO_SIGNATURE.openMirrorChat}
                  ctaLabel="Open Mirror Chat"
                  onPress={openChat}
                />
                {/* Stale: the last-updated time sits under the message. */}
                {view.notice?.kind === 'stale' && (
                  <SignatureNoticeBanner notice={view.notice} onRetry={retry} />
                )}
              </>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default ReflectionRoomEchoSignatureScreen;

// ---------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------

interface CardsStateProps {
  loops: readonly LoopV11[];
  notice: SignatureNotice | null;
  /** Private Mode: hide the cards until Reveal (§14). */
  masked: boolean;
  onReveal: () => void;
  onBack: () => void;
  onRetry: () => void;
  onOpenMap: () => void;
}

const CardsState: React.FC<CardsStateProps> = ({
  loops,
  notice,
  masked,
  onReveal,
  onBack,
  onRetry,
  onOpenMap,
}) => (
  <ScrollView
    contentContainerStyle={styles.scroll}
    showsVerticalScrollIndicator={false}
  >
    {/* Figma 7128:6767 — title row + subhead, 24 gap. */}
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={({ pressed }) => [styles.iconSlot, pressed && styles.pressed]}
        >
          <Image
            source={require('@assets/back-arrow.png')}
            style={styles.backArrow}
            resizeMode="contain"
          />
        </Pressable>
        <Text style={styles.eyebrow} accessibilityRole="header">
          {ECHO_SIGNATURE.eyebrow}
        </Text>
        <View style={styles.iconSlot} accessibilityElementsHidden>
          <Image
            source={require('@assets/rr-info-icon.png')}
            style={styles.infoIcon}
            resizeMode="contain"
          />
        </View>
      </View>
      <Text style={styles.subhead}>{ECHO_SIGNATURE.subhead}</Text>
    </View>

    {notice && <SignatureNoticeBanner notice={notice} onRetry={onRetry} />}

    {masked ? (
      <PrivateModeMask onReveal={onReveal} />
    ) : (
      /* Figma 7938:2849 — 8pt inset list, 12 gap. */
      <View style={styles.cards}>
        {loops.map(loop => (
          <EchoSignatureCard key={loop.loop_family} loop={loop} />
        ))}
      </View>
    )}

    <Button
      variant="primary"
      size="L"
      title={ECHO_SIGNATURE.openEchoMap}
      accessibilityLabel="Open Echo Map"
      onPress={onOpenMap}
      testID="rr-signature-open-map"
    />
  </ScrollView>
);

function isEvidenceMessage(m: SignatureMessage): m is EvidenceMessage {
  return m !== 'analysis_pending' && m !== 'analysis_error';
}

interface LoadingBlockProps {
  body?: string;
  /** Shown for a pending analysis, so the user can ask again after polling. */
  onRetry?: () => void;
}

/** Figma 7128:7468 — loading header, spinner, body. */
const LoadingBlock: React.FC<LoadingBlockProps> = ({
  body = ECHO_SIGNATURE.loadingBody,
  onRetry,
}) => (
  <View style={styles.stateBlock} accessibilityLiveRegion="polite">
    <Text style={styles.stateHeader} accessibilityRole="header">
      {ECHO_SIGNATURE.loadingHeader}
    </Text>
    <ActivityIndicator size="large" color={palette.gold.DEFAULT} />
    <Text style={styles.loadingBody}>{body}</Text>
    {onRetry && (
      <Button
        variant="link"
        size="S"
        title={ECHO_SIGNATURE.retry}
        onPress={onRetry}
        testID="rr-signature-pending-retry"
      />
    )}
  </View>
);

interface StateBlockProps {
  header: string;
  body: string;
  cta: string;
  ctaLabel: string;
  onPress: () => void;
}

/** Figma 7128:7443 / 7128:7112 — header, body, CTA, 40 gap. */
const StateBlock: React.FC<StateBlockProps> = ({
  header,
  body,
  cta,
  ctaLabel,
  onPress,
}) => (
  <View style={styles.stateBlock}>
    <Text style={styles.stateHeader} accessibilityRole="header">
      {header}
    </Text>
    <Text style={styles.stateBody}>{body}</Text>
    <Button
      variant="primary"
      size="L"
      title={cta}
      accessibilityLabel={ctaLabel}
      onPress={onPress}
    />
  </View>
);

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const ICON_SIZE = 24;
const CONTENT_WIDTH = scale(345);
/** Figma 7128:7441: 180 between the header and the state block. */
const STATE_TOP_GAP = 180;
/** Figma 7128:7775: the loading block starts ~85 below the header. */
const LOADING_TOP_GAP = 85;

const headingGlow = {
  textShadowColor: textShadow.glow.color,
  textShadowOffset: textShadow.glow.offset,
  textShadowRadius: textShadow.glow.radius,
};

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  // Figma 7128:6764/6766: 40 below the header, 24 between sections.
  scroll: {
    alignSelf: 'center',
    width: CONTENT_WIDTH,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
    alignItems: 'center',
  },
  headerBlock: {
    alignSelf: 'stretch',
    gap: spacing.xl,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconSlot: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    tintColor: palette.gold.DEFAULT,
  },
  infoIcon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    tintColor: palette.gold.DEFAULT,
  },
  // Heading M (Cormorant) 28/32, paragraph-1, glow.
  eyebrow: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    ...headingGlow,
  },
  // Body S 16/24, paragraph-2.
  subhead: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  cards: {
    alignSelf: 'stretch',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    gap: spacing.s,
  },
  stateScroll: {
    alignSelf: 'center',
    width: CONTENT_WIDTH,
    paddingTop: STATE_TOP_GAP,
    paddingBottom: spacing.xxxl,
    gap: spacing.xxxl,
  },
  loadingScroll: { paddingTop: LOADING_TOP_GAP },
  stateBlock: {
    alignItems: 'center',
    gap: spacing.xxxl,
  },
  stateHeader: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    ...headingGlow,
  },
  stateBody: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  loadingBody: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  pressed: { opacity: 0.7 },
});
