// @visual-qa reflection-room-mirror-moment
/**
 * Reflection Room — Mirror Moment (rr-1.1). Dev-Master:
 *  - options  7128:7808 — title row, info, wave, subhead, 3 options, CONTINUE
 *  - error    7128:8894 — RESULTS NOT AVAILABLE + TRY AGAIN
 *  - loading  7128:9225
 *  - practice 7128:8861 — the shared practice overlay
 *
 * Reads the shared rr-1.1 snapshot store, so the options are the same top
 * three families, in the same order, as Echo Signature (handoff V1.1 §9,
 * §14). Each option's text is the snapshot's action_label (§10).
 *
 * Select, then Continue (disabled until a choice) fetches that family's
 * practice for the snapshot the user saw (§9, §11). Cooldown, no eligible
 * practice, stale snapshot and failures are shown under the options; the
 * family stays visible (§14). Done completes once per practice run and opens
 * Practice Complete (§13). All interaction state lives in useMirrorMoment.
 *
 * Private Mode (§14) masks the options and an open practice until Reveal;
 * the practice run is kept, so revealing again resumes it. Offline keeps the
 * last options with an offline notice; stale shows its last-updated time.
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
import InfoOverlay, {
  type InfoPage,
} from '@features/reflection-room/components/InfoOverlay';
import { RR_HEADER_GAP } from '@features/reflection-room/components/layout';
import MomentActionButton from '@features/reflection-room/components/MomentActionButton';
import {
  MomentLoadingBlock,
  MomentStateBlock,
} from '@features/reflection-room/components/MomentStateBlock';
import MomentWave from '@features/reflection-room/components/MomentWave';
import PracticeOverlay from '@features/reflection-room/components/PracticeOverlay';
import PrivateModeMask from '@features/reflection-room/components/PrivateModeMask';
import RRInfoIcon from '@features/reflection-room/components/RRInfoIcon';
import SignatureNoticeBanner from '@features/reflection-room/components/SignatureNoticeBanner';
import {
  ECHO_SIGNATURE,
  MIRROR_MOMENT,
} from '@features/reflection-room/copy/strings';
import {
  getRRClientV11,
  getSnapshotStore,
  useRRSnapshot,
} from '@features/reflection-room/v11';
import { formatNextEligible } from '@features/reflection-room/v11/recommendPractice';
import {
  snapshotView,
  type SignatureMessage,
} from '@features/reflection-room/v11/signatureView';
import type { LoopV11 } from '@features/reflection-room/v11/types';
import {
  useMirrorMoment,
  type MirrorMoment,
  type MomentPhase,
} from '@features/reflection-room/v11/useMirrorMoment';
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

/** Moment matches the Signature's top list (handoff §9, §14). */
export const MOMENT_MAX_OPTIONS = 3;

const INFO_PAGES: InfoPage[] = [
  MIRROR_MOMENT.infoOverlay1,
  MIRROR_MOMENT.infoOverlay2,
  MIRROR_MOMENT.infoOverlay3,
];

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

/** The line under the options for an unavailable or failed Continue. */
export function outcomeMessage(phase: MomentPhase, now: Date): string | null {
  if (phase.kind !== 'unavailable') return null;
  switch (phase.reason) {
    case 'cooldown':
      return MIRROR_MOMENT.cooldown(
        formatNextEligible(phase.nextEligibleAt, now),
      );
    case 'no_practice':
      return MIRROR_MOMENT.noPractice;
    case 'stale':
      return MIRROR_MOMENT.staleSnapshot;
    case 'error':
      return MIRROR_MOMENT.recommendError;
  }
}

const ReflectionRoomMirrorMomentScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { refresh, ...state } = useRRSnapshot({ refreshOnMount: true });
  const view = snapshotView(state, MOMENT_MAX_OPTIONS);
  usePendingAnalysisPoll(
    state.snapshot?.analysis_status === 'pending',
    refresh,
  );
  const retry = useCallback(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  const onCompleted = useCallback(
    (completionId: string) =>
      navigation.navigate('ReflectionRoomPracticeComplete', { completionId }),
    [navigation],
  );
  const moment = useMirrorMoment({
    client: getRRClientV11(),
    store: getSnapshotStore(),
    snapshotId: state.snapshot?.snapshot_id ?? null,
    loops: view.kind === 'cards' ? view.loops : [],
    onCompleted,
  });
  const [showInfo, setShowInfo] = useState(false);
  const privacy = useRoomPrivacy('mirror_moment');
  const openChat = () => navigation.navigate('MirrorChat');
  const practiceShown = moment.phase.kind === 'practice' && !privacy.masked;
  const overlayOpen = showInfo || practiceShown;

  return (
    <BackgroundWrapper style={styles.bg} variant="starfield">
      <SafeAreaView style={styles.safe}>
        {/* Header and content are hidden from VoiceOver and TalkBack together
            while an overlay is open (accessibilityViewIsModal is iOS-only). */}
        <View
          style={styles.flex}
          accessibilityElementsHidden={overlayOpen}
          importantForAccessibility={
            overlayOpen ? 'no-hide-descendants' : 'auto'
          }
          testID="rr-moment-background"
        >
          <LogoHeader showHomeButton />
          <View style={styles.flex}>
            {view.kind === 'cards' ? (
              <OptionsState
                loops={view.loops}
                moment={moment}
                masked={privacy.masked}
                onReveal={privacy.reveal}
                notice={
                  view.notice && (
                    <SignatureNoticeBanner
                      notice={view.notice}
                      onRetry={retry}
                      refreshFailedMessage={MIRROR_MOMENT.refreshFailed}
                    />
                  )
                }
                onBack={() => navigation.goBack()}
                onInfo={() => setShowInfo(true)}
              />
            ) : (
              <ScrollView
                contentContainerStyle={styles.stateScroll}
                showsVerticalScrollIndicator={false}
              >
                <StateTitleRow
                  onBack={() => navigation.goBack()}
                  onInfo={() => setShowInfo(true)}
                />
                {view.kind === 'loading' && <MomentLoadingBlock />}
                {view.kind === 'error' && (
                  <MomentStateBlock
                    header={MIRROR_MOMENT.errorHeader}
                    body={
                      view.offline
                        ? ECHO_SIGNATURE.offlineBody
                        : MIRROR_MOMENT.errorBody
                    }
                    cta={MIRROR_MOMENT.tryAgain}
                    ctaLabel="Try again"
                    onPress={retry}
                  />
                )}
                {view.kind === 'message' &&
                  view.message === 'analysis_pending' && (
                    <MomentLoadingBlock
                      body={ECHO_SIGNATURE.analysisPending}
                      onRetry={retry}
                      retryLabel={ECHO_SIGNATURE.retry}
                    />
                  )}
                {view.kind === 'message' &&
                  view.message === 'analysis_error' && (
                    <MomentStateBlock
                      header={MIRROR_MOMENT.errorHeader}
                      body={ECHO_SIGNATURE.analysisError}
                      cta={MIRROR_MOMENT.tryAgain}
                      ctaLabel="Try again"
                      onPress={retry}
                    />
                  )}
                {view.kind === 'message' && isEvidenceMessage(view.message) && (
                  <>
                    {view.notice && view.notice.kind !== 'stale' && (
                      <SignatureNoticeBanner
                        notice={view.notice}
                        onRetry={retry}
                        refreshFailedMessage={MIRROR_MOMENT.refreshFailed}
                      />
                    )}
                    <MomentStateBlock
                      {...MESSAGE_COPY[view.message]}
                      cta={ECHO_SIGNATURE.openMirrorChat}
                      ctaLabel="Open Mirror Chat"
                      onPress={openChat}
                    />
                    {/* Stale: the last-updated time sits under the message. */}
                    {view.notice?.kind === 'stale' && (
                      <SignatureNoticeBanner
                        notice={view.notice}
                        onRetry={retry}
                      />
                    )}
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </View>

        {practiceShown && moment.phase.kind === 'practice' && (
          <PracticeOverlay
            family={moment.phase.recommendation.loop_family}
            practice={moment.phase.recommendation.practice}
            helpful={moment.phase.helpful}
            onHelpful={moment.setHelpful}
            saving={moment.phase.saving}
            failed={moment.phase.failed}
            onDone={() => {
              moment.done().catch(() => undefined);
            }}
            onClose={moment.close}
          />
        )}
      </SafeAreaView>
      {/* Outside the SafeAreaView so the scrim also dims the insets. */}
      {showInfo && (
        <InfoOverlay pages={INFO_PAGES} onDismiss={() => setShowInfo(false)} />
      )}
    </BackgroundWrapper>
  );
};

export default ReflectionRoomMirrorMomentScreen;

/**
 * Back · MIRROR MOMENT · info for the empty/loading/error states, which have
 * no wave art to carry the info icon. Without it those states had no way
 * back but Home.
 */
const StateTitleRow: React.FC<{ onBack: () => void; onInfo: () => void }> = ({
  onBack,
  onInfo,
}) => (
  <View style={styles.titleRow}>
    <Pressable
      onPress={onBack}
      accessibilityRole="button"
      accessibilityLabel={MIRROR_MOMENT.backNav}
      hitSlop={8}
      style={styles.iconSlot}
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
      {MIRROR_MOMENT.eyebrow}
    </Text>
    <Pressable
      onPress={onInfo}
      accessibilityRole="button"
      accessibilityLabel="About Mirror Moment"
      hitSlop={8}
      style={styles.iconSlot}
    >
      <RRInfoIcon />
    </Pressable>
  </View>
);

function isEvidenceMessage(m: SignatureMessage): m is EvidenceMessage {
  return m !== 'analysis_pending' && m !== 'analysis_error';
}

// ---------------------------------------------------------------------------

interface OptionsStateProps {
  loops: readonly LoopV11[];
  moment: MirrorMoment;
  /** Private Mode: hide the options until Reveal (§14). */
  masked: boolean;
  onReveal: () => void;
  notice: React.ReactNode;
  onBack: () => void;
  onInfo: () => void;
}

const OptionsState: React.FC<OptionsStateProps> = ({
  loops,
  moment,
  masked,
  onReveal,
  notice,
  onBack,
  onInfo,
}) => {
  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      {/* Figma 7128:8137 — back, centred heading. */}
      <View style={styles.titleRow}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={MIRROR_MOMENT.backNav}
          hitSlop={8}
          style={styles.iconSlot}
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
          {MIRROR_MOMENT.eyebrow}
        </Text>
        <View style={styles.iconSlot} />
      </View>

      {/* Figma 7128:8140 — info (right) over the wave, 2 gap. */}
      <View style={styles.artBlock}>
        <Pressable
          onPress={onInfo}
          accessibilityRole="button"
          accessibilityLabel="About Mirror Moment"
          hitSlop={8}
          style={[styles.iconSlot, styles.infoButton]}
        >
          <RRInfoIcon />
        </Pressable>
        <MomentWave />
      </View>

      <Text style={styles.subhead}>{MIRROR_MOMENT.subhead}</Text>

      {notice}

      {masked ? (
        <PrivateModeMask onReveal={onReveal} />
      ) : (
        <Choices loops={loops} moment={moment} />
      )}
    </ScrollView>
  );
};

/** Figma 7128:8146 — options (16 gap), divider, CONTINUE. */
const Choices: React.FC<{
  loops: readonly LoopV11[];
  moment: MirrorMoment;
}> = ({ loops, moment }) => {
  const { selected, phase } = moment;
  const recommending = phase.kind === 'recommending';
  const message = outcomeMessage(phase, new Date());
  return (
    <View style={styles.choices}>
      <View
        style={styles.options}
        accessibilityRole="radiogroup"
        testID="rr-moment-options"
      >
        {loops.map(loop => (
          <MomentActionButton
            key={loop.loop_family}
            label={loop.action_label}
            selected={selected?.loop_family === loop.loop_family}
            disabled={recommending}
            onPress={() => moment.select(loop.loop_family)}
            testID={`rr-moment-option-${loop.loop_family}`}
          />
        ))}
      </View>
      {message !== null && (
        <Text
          style={styles.outcome}
          accessibilityLiveRegion="polite"
          testID="rr-moment-outcome"
        >
          {message}
        </Text>
      )}
      <View style={styles.divider} />
      <Button
        variant="primary"
        size="L"
        title={MIRROR_MOMENT.continue}
        accessibilityLabel="Continue"
        disabled={selected === null || recommending}
        onPress={() => {
          moment.continueToPractice().catch(() => undefined);
        }}
        testID="rr-moment-continue"
      />
    </View>
  );
};

// ---------------------------------------------------------------------------

const ICON = 24;
const CONTENT_WIDTH = scale(345);
const DIVIDER_WIDTH = scale(227);

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  // Figma 7128:8133/8135: 40 below the header, 34 between sections.
  scroll: {
    alignSelf: 'center',
    width: CONTENT_WIDTH,
    paddingTop: RR_HEADER_GAP,
    paddingBottom: spacing.xxxl,
    gap: 34,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
  },
  iconSlot: {
    width: ICON,
    height: ICON,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: { width: ICON, height: ICON, tintColor: palette.gold.DEFAULT },
  // Heading M 28/32, paragraph-1, glow.
  eyebrow: {
    flex: 1,
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  artBlock: { gap: 2 },
  infoButton: { alignSelf: 'flex-end' },
  // Body S 16/24, paragraph-2.
  subhead: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  choices: { alignItems: 'center', gap: spacing.m },
  // Shrink-wraps to the widest option (min 240) and stretches the others to
  // it, so every option keeps the same label size (real labels vary).
  options: {
    alignSelf: 'center',
    alignItems: 'stretch',
    maxWidth: '100%',
    gap: spacing.m,
  },
  outcome: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
    textAlign: 'center',
    paddingHorizontal: spacing.m,
  },
  // Figma 7128:8151: 227 wide, 0.5 white line. The options frame (7128:8147)
  // is 12 taller than its three 52pt rows, so the line sits 28 below the last
  // option (16 gap + 12).
  divider: {
    marginTop: spacing.s,
    width: DIVIDER_WIDTH,
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.gold.subtlest,
  },
  stateScroll: {
    alignSelf: 'center',
    width: CONTENT_WIDTH,
    // Title row now sits at the top of every state, as on the Map; the
    // old 180pt drop only placed a title-less message.
    paddingTop: RR_HEADER_GAP,
    paddingBottom: spacing.xxxl,
    gap: spacing.xxxl,
  },
});
