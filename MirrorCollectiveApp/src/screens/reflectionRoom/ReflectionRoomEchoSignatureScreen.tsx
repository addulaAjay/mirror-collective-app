// @visual-qa reflection-room-echo-signature
/**
 * Reflection Room — Echo Signature (rr-1.1). Dev-Master:
 *  - cards   7128:6439 — title row, subhead, 1–3 recognition cards, OPEN ECHO MAP
 *  - error   7128:6806 — RESULTS NOT AVAILABLE + TRY AGAIN
 *  - message 7128:7137 — none found (NO LOOPS FOUND / "All quiet for now." /
 *            GO HOME); the layout for no evidence and stale too
 *  - loading 7128:7468
 *
 * Only the cards have the Back · ECHO SIGNATURE · info row. Loading, error,
 * none-found and the unframed states that share their blocks (pending,
 * stale, no evidence, offline) drop it, as Figma does (FIGMA_VS_HANDOFF #17);
 * Home stays in the header.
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
import React, { useCallback, useState } from 'react';
import {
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
import InfoOverlay, {
  type InfoPage,
} from '@features/reflection-room/components/InfoOverlay';
import {
  RR_HEADER_GAP,
  RR_LOADING_TOP_GAP,
  RR_STATE_TOP_GAP,
} from '@features/reflection-room/components/layout';
import PrivateModeMask from '@features/reflection-room/components/PrivateModeMask';
import SignatureNoticeBanner from '@features/reflection-room/components/SignatureNoticeBanner';
import TuningIcons from '@features/reflection-room/components/TuningIcons';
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
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';
import type { RootStackParamList } from '@types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

/** Messages about the evidence itself, each with its own CTA. */
type EvidenceMessage = Exclude<
  SignatureMessage,
  'analysis_pending' | 'analysis_error'
>;

interface MessageCopy {
  header: string;
  body: string;
  cta: string;
  ctaLabel: string;
  target: 'MirrorChat' | 'TalkToMirror';
}

const OPEN_CHAT = {
  cta: ECHO_SIGNATURE.openMirrorChat,
  ctaLabel: 'Open Mirror Chat',
  target: 'MirrorChat',
} as const;

const MESSAGE_COPY: Readonly<Record<EvidenceMessage, MessageCopy>> = {
  insufficient_evidence: {
    header: ECHO_SIGNATURE.noEvidenceHeader,
    body: ECHO_SIGNATURE.noEvidenceBody,
    ...OPEN_CHAT,
  },
  stale: {
    header: ECHO_SIGNATURE.staleHeader,
    body: ECHO_SIGNATURE.staleBody,
    ...OPEN_CHAT,
  },
  // Figma 7128:7137 "None found": GO HOME to Home (TalkToMirror).
  no_active: {
    header: ECHO_SIGNATURE.noActiveHeader,
    body: ECHO_SIGNATURE.noneFoundBody,
    cta: ECHO_SIGNATURE.goHome,
    ctaLabel: 'Go home',
    target: 'TalkToMirror',
  },
};

// Dev-Master 7128:10394 / 7128:10402.
const INFO_PAGES: InfoPage[] = [
  ECHO_SIGNATURE.infoOverlay1,
  ECHO_SIGNATURE.infoOverlay2,
];

const ReflectionRoomEchoSignatureScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { refresh, ...state } = useRRSnapshot({ refreshOnMount: true });
  const view = signatureView(state);
  const privacy = useRoomPrivacy('echo_signature');
  const [showInfo, setShowInfo] = useState(false);
  usePendingAnalysisPoll(
    state.snapshot?.analysis_status === 'pending',
    refresh,
  );

  // The store keeps its own error state; nothing else to do on failure here.
  const retry = useCallback(() => {
    refresh().catch(() => undefined);
  }, [refresh]);
  const loadingLayout =
    view.kind === 'loading' ||
    (view.kind === 'message' && view.message === 'analysis_pending');
  const evidence =
    view.kind === 'message' && isEvidenceMessage(view.message)
      ? MESSAGE_COPY[view.message]
      : null;
  const notice = view.kind === 'message' ? view.notice : null;

  return (
    <BackgroundWrapper style={styles.bg} scrollable>
      <SafeAreaView style={styles.safe}>
        {/* Header and content are hidden from VoiceOver and TalkBack together
            while the info is open (accessibilityViewIsModal is iOS-only). */}
        <View
          style={styles.flex}
          accessibilityElementsHidden={showInfo}
          importantForAccessibility={showInfo ? 'no-hide-descendants' : 'auto'}
          testID="rr-signature-background"
        >
          <LogoHeader showHomeButton />
          {view.kind === 'cards' ? (
            <CardsState
              loops={view.loops}
              notice={view.notice}
              masked={privacy.masked}
              onReveal={privacy.reveal}
              onBack={() => navigation.goBack()}
              onInfo={() => setShowInfo(true)}
              onRetry={retry}
              onOpenMap={() => navigation.navigate('ReflectionRoomEchoMap')}
            />
          ) : (
            <ScrollView
              contentContainerStyle={[
                styles.stateScroll,
                loadingLayout && styles.loadingScroll,
              ]}
              showsVerticalScrollIndicator={false}
            >
              {view.kind === 'loading' && (
                <LoadingBlock detail={ECHO_SIGNATURE.loadingDetail} />
              )}
              {view.kind === 'message' &&
                view.message === 'analysis_pending' && (
                  <>
                    {view.notice && (
                      <SignatureNoticeBanner
                        notice={view.notice}
                        onRetry={retry}
                      />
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
              {evidence && (
                <>
                  {notice && notice.kind !== 'stale' && (
                    <SignatureNoticeBanner notice={notice} onRetry={retry} />
                  )}
                  <StateBlock
                    header={evidence.header}
                    body={evidence.body}
                    cta={evidence.cta}
                    ctaLabel={evidence.ctaLabel}
                    onPress={() => navigation.navigate(evidence.target)}
                  />
                  {/* Stale: the last-updated time sits under the message. */}
                  {notice?.kind === 'stale' && (
                    <SignatureNoticeBanner notice={notice} onRetry={retry} />
                  )}
                </>
              )}
            </ScrollView>
          )}
        </View>
      </SafeAreaView>
      {/* Outside the SafeAreaView so the scrim also dims the status-bar and
          home-indicator insets, like the landing overlay. */}
      {showInfo && (
        <InfoOverlay pages={INFO_PAGES} onDismiss={() => setShowInfo(false)} />
      )}
    </BackgroundWrapper>
  );
};

export default ReflectionRoomEchoSignatureScreen;

// ---------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------

/** Figma 7128:6767 — back · ECHO SIGNATURE · info, then the subhead. Cards
 * only: the state layouts have no title row (Figma 7128:6806 / 7137 / 7468). */
const SignatureTitle: React.FC<{ onBack: () => void; onInfo: () => void }> = ({
  onBack,
  onInfo,
}) => (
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
      <Text
        style={styles.eyebrow}
        maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
        accessibilityRole="header"
      >
        {ECHO_SIGNATURE.eyebrow}
      </Text>
      <Pressable
        onPress={onInfo}
        accessibilityRole="button"
        accessibilityLabel="About Echo Signature"
        hitSlop={8}
        style={({ pressed }) => [styles.iconSlot, pressed && styles.pressed]}
      >
        <Image
          source={require('@assets/rr-info-icon.png')}
          style={styles.infoIcon}
          resizeMode="contain"
        />
      </Pressable>
    </View>
    <Text style={styles.subhead}>{ECHO_SIGNATURE.subhead}</Text>
  </View>
);

interface CardsStateProps {
  loops: readonly LoopV11[];
  notice: SignatureNotice | null;
  /** Private Mode: hide the cards until Reveal (§14). */
  masked: boolean;
  onReveal: () => void;
  onBack: () => void;
  onInfo: () => void;
  onRetry: () => void;
  onOpenMap: () => void;
}

const CardsState: React.FC<CardsStateProps> = ({
  loops,
  notice,
  masked,
  onReveal,
  onBack,
  onInfo,
  onRetry,
  onOpenMap,
}) => (
  <ScrollView
    contentContainerStyle={styles.scroll}
    showsVerticalScrollIndicator={false}
  >
    <SignatureTitle onBack={onBack} onInfo={onInfo} />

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
  /**
   * Inter paragraph 24 under the body (Figma 7128:7806). The pending-analysis
   * variant passes none and keeps one line.
   */
  detail?: string;
  /** Shown for a pending analysis, so the user can ask again after polling. */
  onRetry?: () => void;
}

/**
 * Figma 7128:7468 — loading header, the four tuning icons 60 below it
 * (7128:7775 gap 60), then the body where Figma places it (7128:7803, 274
 * below the header top: 60 + 70pt icons + 80), with the optional detail
 * paragraph 24 under it (7128:7804 gap 24).
 */
const LoadingBlock: React.FC<LoadingBlockProps> = ({
  body = ECHO_SIGNATURE.loadingBody,
  detail,
  onRetry,
}) => (
  <View
    style={styles.loadingBlock}
    accessibilityLiveRegion="polite"
    testID="rr-signature-loading"
  >
    <Text
      style={styles.stateHeader}
      maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
      accessibilityRole="header"
    >
      {ECHO_SIGNATURE.loadingHeader}
    </Text>
    <TuningIcons />
    <View style={styles.loadingMessage}>
      <Text style={styles.loadingBody}>{body}</Text>
      {detail ? <Text style={styles.loadingDetail}>{detail}</Text> : null}
    </View>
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
    <Text
      style={styles.stateHeader}
      maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
      accessibilityRole="header"
    >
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
/** Figma 7128:7775 gap. */
const LOADING_GAP = 60;
/** Figma 7128:7803 sits 80 below the 70pt icons; the gap gives 60 of it. */
const LOADING_BODY_EXTRA = 20;
const CONTENT_WIDTH = scale(345);

const headingGlow = {
  textShadowColor: textShadow.glow.color,
  textShadowOffset: textShadow.glow.offset,
  textShadowRadius: textShadow.glow.radius,
};

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  // Figma 7128:6764/6766: 40 below the header frame (RR_HEADER_GAP takes
  // off LogoHeader's own bottom pad), 24 between sections.
  scroll: {
    alignSelf: 'center',
    width: CONTENT_WIDTH,
    paddingTop: RR_HEADER_GAP,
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
  // Heading M (Cormorant) 28/32, paragraph-1, glow. flex: 1 keeps the
  // icons on-screen when large text widens the title.
  eyebrow: {
    flex: 1,
    marginHorizontal: spacing.s,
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
  // Figma 7128:6806 / 7128:7137: no title row; the message starts 180 below
  // the header frame. Scrolls, so the CTA is reachable on an iPhone SE.
  stateScroll: {
    alignSelf: 'center',
    width: CONTENT_WIDTH,
    paddingTop: RR_STATE_TOP_GAP,
    paddingBottom: spacing.xxxl,
    gap: spacing.xxxl,
  },
  // Figma 7128:7468: the loading heading sits 85 below the header frame.
  loadingScroll: { paddingTop: RR_LOADING_TOP_GAP },
  stateBlock: {
    alignItems: 'center',
    gap: spacing.xxxl,
  },
  // Figma 7128:7775: 60 between the heading and the icons.
  loadingBlock: {
    alignItems: 'center',
    gap: LOADING_GAP,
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
  loadingMessage: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: LOADING_BODY_EXTRA,
    gap: spacing.xl,
  },
  loadingBody: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  // Figma 7128:7806: Body S 16/24, paragraph-2.
  loadingDetail: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  pressed: { opacity: 0.7 },
});
