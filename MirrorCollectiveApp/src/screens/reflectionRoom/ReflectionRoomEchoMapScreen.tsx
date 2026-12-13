// @visual-qa reflection-room-echo-map
/**
 * Reflection Room — Echo Map (rr-1.1). Dev-Master:
 *  - map     7128:2411 — title row, subhead, orbit field, footer, CTA
 *  - detail  7744:2750 — tap overlay (LoopOverlay)
 *  - loading 7128:3134 — loading heading in the title position + icon-only field
 *  - error   7128:2795 — RESULTS NOT AVAILABLE + TRY AGAIN, 180 below the header
 *
 * Only the map has the Back · ECHO MAP · info row. Loading, error and the
 * unframed states that share their blocks (pending, stale, no evidence, no
 * active, offline) drop it, as Figma does (FIGMA_VS_HANDOFF #17); Home stays
 * in the header.
 * Reads the shared rr-1.1 snapshot store, so it shows the same families,
 * trends and order as Echo Signature (handoff V1.1 §9). State selection is
 * `mapView` (the Signature rules, up to six loops). The field encodes
 * intensity as distance from YOU (which of Figma's six circles a pattern
 * attaches to) and trend as the node colour (grey for Building history).
 * No on-screen legend (owner decision, matches Figma): Figma's footer sits
 * under the field, and trend is explained in the info popup and each node's
 * screen-reader label (FIGMA_VS_HANDOFF #4). The shared 10s pulse is off
 * when the user's reduced-motion preference or the OS Reduce Motion setting
 * is on. With Private Mode on, the field (and its detail overlay) is masked
 * until Reveal (§14). Offline keeps the last map with an offline notice.
 * Continue opens Mirror Moment.
 */

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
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
import EchoMapField, {
  EchoMapSkeleton,
} from '@features/reflection-room/components/EchoMapField';
import InfoOverlay, {
  type InfoPage,
} from '@features/reflection-room/components/InfoOverlay';
import {
  RR_HEADER_GAP,
  RR_STATE_TOP_GAP,
} from '@features/reflection-room/components/layout';
import LoopOverlay from '@features/reflection-room/components/LoopOverlay';
import PrivateModeMask from '@features/reflection-room/components/PrivateModeMask';
import SignatureNoticeBanner from '@features/reflection-room/components/SignatureNoticeBanner';
import {
  ECHO_MAP,
  ECHO_SIGNATURE,
} from '@features/reflection-room/copy/strings';
import { useReflectionRoomPrefs } from '@features/reflection-room/state/useReflectionRoomPrefs';
import { useRRSnapshot } from '@features/reflection-room/v11';
import { mapView } from '@features/reflection-room/v11/mapView';
import type {
  SignatureMessage,
  SignatureNotice,
} from '@features/reflection-room/v11/signatureView';
import type { LoopFamily } from '@features/reflection-room/v11/types';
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

type EvidenceMessage = Exclude<
  SignatureMessage,
  'analysis_pending' | 'analysis_error'
>;

/** Same handoff copy as the Signature: the messages describe the evidence. */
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

const INFO_PAGES: InfoPage[] = [
  ECHO_MAP.infoOverlay1,
  ECHO_MAP.infoOverlay2,
  ECHO_MAP.infoOverlay3,
];

const ReflectionRoomEchoMapScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { refresh, ...state } = useRRSnapshot({ refreshOnMount: true });
  const view = mapView(state);
  // User preference OR the OS setting (§14 "Respect reduced motion").
  const reduceMotion = useReflectionRoomPrefs().reduced_motion;
  // The backend's reveal beacon has no Echo Map surface, so none is sent.
  const privacy = useRoomPrivacy(null);
  // Keep the family, not the loop: the overlay always shows the current
  // snapshot's values and closes if that family is no longer on the map.
  const [selectedFamily, setSelectedFamily] = useState<LoopFamily | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const selected =
    view.kind === 'cards' && selectedFamily !== null && !privacy.masked
      ? view.loops.find(l => l.loop_family === selectedFamily) ?? null
      : null;
  useEffect(() => {
    if (selectedFamily !== null && selected === null) setSelectedFamily(null);
  }, [selected, selectedFamily]);
  const closeDetail = useCallback(() => setSelectedFamily(null), []);
  const overlayOpen = selected !== null || showInfo;
  usePendingAnalysisPoll(
    state.snapshot?.analysis_status === 'pending',
    refresh,
  );

  // The store keeps its own error state; nothing else to do on failure here.
  const retry = useCallback(() => {
    refresh().catch(() => undefined);
  }, [refresh]);
  const openChat = () => navigation.navigate('MirrorChat');
  const notice =
    view.kind === 'cards' || view.kind === 'message' ? view.notice : null;
  // 7128:3134 puts the loading heading where the title row sits on the map;
  // the message states start 180 below the header (7128:2795).
  const loadingLayout =
    view.kind === 'loading' ||
    (view.kind === 'message' && view.message === 'analysis_pending');

  return (
    <BackgroundWrapper style={styles.bg} scrollable>
      <SafeAreaView style={styles.safe}>
        {/* Header and content are hidden from VoiceOver and TalkBack together
            while an overlay is open (§14; accessibilityViewIsModal is
            iOS-only). */}
        <View
          style={styles.flex}
          accessibilityElementsHidden={overlayOpen}
          importantForAccessibility={
            overlayOpen ? 'no-hide-descendants' : 'auto'
          }
          testID="rr-map-content"
        >
          <LogoHeader showHomeButton />
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              view.kind !== 'cards' && !loadingLayout && styles.stateScroll,
            ]}
            showsVerticalScrollIndicator={false}
          >
            {view.kind === 'cards' && (
              <TitleBlock
                onBack={() => navigation.goBack()}
                onInfo={() => setShowInfo(true)}
              />
            )}
            {view.kind === 'loading' && <LoadingBlock />}
            {view.kind === 'error' && (
              <StateBlock
                header={ECHO_MAP.errorHeader}
                body={
                  view.offline ? ECHO_SIGNATURE.offlineBody : ECHO_MAP.errorBody
                }
                cta={ECHO_SIGNATURE.tryAgain}
                ctaLabel="Try again"
                onPress={retry}
              />
            )}
            {view.kind === 'message' && view.message === 'analysis_pending' && (
              <LoadingBlock
                body={ECHO_SIGNATURE.analysisPending}
                onRetry={retry}
              />
            )}
            {view.kind === 'message' && view.message === 'analysis_error' && (
              <StateBlock
                header={ECHO_MAP.errorHeader}
                body={ECHO_SIGNATURE.analysisError}
                cta={ECHO_SIGNATURE.tryAgain}
                ctaLabel="Try again"
                onPress={retry}
              />
            )}
            {view.kind === 'message' && isEvidenceMessage(view.message) && (
              <>
                {notice?.kind !== 'stale' && (
                  <Notice notice={notice} onRetry={retry} />
                )}
                <StateBlock
                  {...MESSAGE_COPY[view.message]}
                  cta={ECHO_SIGNATURE.openMirrorChat}
                  ctaLabel="Open Mirror Chat"
                  onPress={openChat}
                />
                {/* Stale: the last-updated time sits under the message. */}
                {notice?.kind === 'stale' && (
                  <Notice notice={notice} onRetry={retry} />
                )}
              </>
            )}
            {view.kind === 'cards' && (
              <>
                <Notice notice={notice} onRetry={retry} />
                {/* Figma 7128:2793 sits 16 under the field (column gap 24). */}
                <View style={styles.fieldBlock}>
                  {privacy.masked ? (
                    <PrivateModeMask onReveal={privacy.reveal} />
                  ) : (
                    <EchoMapField
                      loops={view.loops}
                      size={FIELD_SIZE}
                      reduceMotion={reduceMotion}
                      onSelect={l => setSelectedFamily(l.loop_family)}
                    />
                  )}
                  <Text
                    style={styles.footer}
                    maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
                  >
                    {ECHO_MAP.footer}
                  </Text>
                </View>
                <Button
                  variant="primary"
                  size="L"
                  title={ECHO_MAP.viewMirrorMoment}
                  accessibilityLabel="View Mirror Moment"
                  onPress={() =>
                    navigation.navigate('ReflectionRoomMirrorMoment')
                  }
                  testID="rr-map-continue"
                />
              </>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
      {/* Overlays sit outside the SafeAreaView so their scrim also dims the
          status-bar and home-indicator insets. */}
      {selected && <LoopOverlay loop={selected} onDismiss={closeDetail} />}
      {showInfo && (
        <InfoOverlay pages={INFO_PAGES} onDismiss={() => setShowInfo(false)} />
      )}
    </BackgroundWrapper>
  );
};

export default ReflectionRoomEchoMapScreen;

function isEvidenceMessage(m: SignatureMessage): m is EvidenceMessage {
  return m !== 'analysis_pending' && m !== 'analysis_error';
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

const Notice: React.FC<{
  notice: SignatureNotice | null;
  onRetry: () => void;
}> = ({ notice, onRetry }) =>
  notice ? (
    <SignatureNoticeBanner
      notice={notice}
      onRetry={onRetry}
      refreshFailedMessage={ECHO_MAP.refreshFailed}
    />
  ) : null;

/** Figma 7128:2739 — back · ECHO MAP · info, then the subhead (16 gap). */
const TitleBlock: React.FC<{ onBack: () => void; onInfo: () => void }> = ({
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
          style={styles.icon}
          resizeMode="contain"
        />
      </Pressable>
      <Text
        style={styles.title}
        maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
        accessibilityRole="header"
      >
        {ECHO_MAP.eyebrow}
      </Text>
      <Pressable
        onPress={onInfo}
        accessibilityRole="button"
        accessibilityLabel="About the Echo Map"
        hitSlop={8}
        style={({ pressed }) => [styles.iconSlot, pressed && styles.pressed]}
      >
        <Image
          source={require('@assets/rr-info-icon.png')}
          style={styles.icon}
          resizeMode="contain"
        />
      </Pressable>
    </View>
    <Text style={styles.subhead}>{ECHO_MAP.subhead}</Text>
  </View>
);

/** Figma 7128:3134 — loading title over the icon-only field, 40 gap. */
const LoadingBlock: React.FC<{ body?: string; onRetry?: () => void }> = ({
  body,
  onRetry,
}) => (
  <View
    style={styles.loadingBlock}
    accessibilityLiveRegion="polite"
    testID="rr-map-loading"
  >
    <Text
      style={styles.heading}
      maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
      accessibilityRole="header"
    >
      {ECHO_MAP.loadingHeader}
    </Text>
    {body !== undefined && <Text style={styles.stateBody}>{body}</Text>}
    {onRetry && (
      <Button
        variant="link"
        size="S"
        title={ECHO_SIGNATURE.retry}
        onPress={onRetry}
        testID="rr-map-pending-retry"
      />
    )}
    <EchoMapSkeleton size={FIELD_SIZE} />
  </View>
);

interface StateBlockProps {
  header: string;
  body: string;
  cta: string;
  ctaLabel: string;
  onPress: () => void;
}

/** Figma 7128:3101 — header, body, CTA, 40 gap. */
const StateBlock: React.FC<StateBlockProps> = ({
  header,
  body,
  cta,
  ctaLabel,
  onPress,
}) => (
  <View style={styles.stateBlock}>
    <Text
      style={styles.heading}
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
const CONTENT_WIDTH = scale(345);
const FIELD_SIZE = CONTENT_WIDTH;

const headingGlow = {
  textShadowColor: textShadow.glow.color,
  textShadowOffset: textShadow.glow.offset,
  textShadowRadius: textShadow.glow.radius,
};

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  // Figma 7128:2736/2738: 40 below the header frame (RR_HEADER_GAP takes off
  // LogoHeader's own bottom pad), 24 between sections.
  scroll: {
    alignSelf: 'center',
    width: CONTENT_WIDTH,
    paddingTop: RR_HEADER_GAP,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
    alignItems: 'center',
  },
  // Figma 7128:3099: the message starts 180 below the header frame.
  stateScroll: { paddingTop: RR_STATE_TOP_GAP },
  headerBlock: { alignSelf: 'stretch', gap: spacing.m },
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
  icon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    tintColor: palette.gold.DEFAULT,
  },
  // Heading M (Cormorant) 28/32, paragraph-1, glow.
  heading: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    ...headingGlow,
  },
  // The title between Back and info: flex: 1 keeps the icons on-screen
  // when large text widens it.
  title: {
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
  fieldBlock: { alignItems: 'center', gap: spacing.m },
  // Heading XS Italic (Cormorant) 20/24, Paragraph-2 (7128:2793).
  footer: {
    fontFamily: fontFamily.headingItalic,
    fontStyle: 'italic',
    fontSize: fontSize.l,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  loadingBlock: { alignItems: 'center', gap: spacing.xxxl },
  stateBlock: {
    alignItems: 'center',
    gap: spacing.xxxl,
  },
  stateBody: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  pressed: { opacity: 0.7 },
});
