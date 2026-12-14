// @visual-qa mirror-pledge-v2
/**
 * Mirror Pledge — All Causes (Figma 8162:689) with the vote confirm overlay
 * (8162:2417). Reached from the Ledger's VIEW CAUSES.
 *
 * The cycle's candidates come from GET /api/pledge/state. VOTE FOR THIS
 * CAUSE shows only when the phase is voting_open, the user is eligible and
 * has not voted; otherwise the list is read-only and marks the user's vote.
 *
 * CONFIRM sends POST /votes with the attempt's Idempotency-Key:
 *   success (201 / 200 / 409 already_voted) → Vote confirmation (2034)
 *   refused (closed, not open, not eligible, 404, 422) → inline message here
 *   feature_disabled → Coming Soon
 *   network / unknown → "Your vote didn't go through" (2048), which retries
 *   the same attempt. Re-confirming the same cause here also reuses it.
 */

import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import Button from '@components/Button';
import {
  CAUSES_COPY,
  LEDGER_COPY,
  buildPledgeCausesView,
  confirmationParamsAfterVote,
  getPledgeClient,
  newVoteAttempt,
  reportVoteFlowError,
  usePledgeState,
  useVoteSubmit,
  type PledgeCauseCardView,
  type VoteAttempt,
  type VoteOutcome,
} from '@features/pledge';
import PledgeCauseCard from '@features/pledge/components/PledgeCauseCard';
import PledgeScreenLayout from '@features/pledge/components/PledgeScreenLayout';
import VoteConfirmOverlay from '@features/pledge/components/VoteConfirmOverlay';
import {
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  moderateScale,
  palette,
  spacing,
  textShadow,
  verticalScale,
} from '@theme';

type Nav = {
  navigate: (r: string, p?: object) => void;
  replace: (r: string, p?: object) => void;
};

const CauseList = ({
  cards,
  canVote,
  onVote,
}: {
  cards: PledgeCauseCardView[];
  canVote: boolean;
  onVote: (card: PledgeCauseCardView) => void;
}) => (
  <View style={styles.cards}>
    {cards.map(card => (
      <PledgeCauseCard
        key={card.causeId}
        testID={`pledge-cause-${card.causeId}`}
        causeId={card.causeId}
        name={card.name}
        description={card.description}
        showStar
        partnerName={card.partnerName}
        footer={
          canVote ? (
            <Button
              variant="primary"
              size="S"
              title={CAUSES_COPY.vote}
              onPress={() => onVote(card)}
              testID={`pledge-vote-${card.causeId}`}
            />
          ) : card.isMyVote ? (
            <Text style={styles.yourVote}>{CAUSES_COPY.yourVote}</Text>
          ) : null
        }
      />
    ))}
    <Text style={styles.footer}>{CAUSES_COPY.footer}</Text>
  </View>
);

const MirrorPledgeCausesScreen: React.FC = () => {
  const navigation = useNavigation() as unknown as Nav;
  const { state, loading, error, refresh } = usePledgeState();
  const { submitting, submit } = useVoteSubmit();
  const [chosen, setChosen] = useState<PledgeCauseCardView | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // The last attempt that did not succeed: re-confirming the same cause
  // re-sends it with the same Idempotency-Key.
  const pending = useRef<VoteAttempt | null>(null);

  const disabled = error?.code === 'feature_disabled';
  useEffect(() => {
    if (disabled) navigation.replace('TheMirrorPledge');
  }, [disabled, navigation]);

  const view = state ? buildPledgeCausesView(state) : null;

  // A stored attempt only applies to the same cycle while no vote is
  // stored (e.g. a retry on the error screen succeeded or was refused).
  const currentCycleId = state?.cycle?.cycle_id ?? null;
  const storedVote = state?.my_vote?.cause_id ?? null;
  useEffect(() => {
    if (
      pending.current &&
      (storedVote || pending.current.cycleId !== currentCycleId)
    ) {
      pending.current = null;
    }
  }, [currentCycleId, storedVote]);

  const attemptFor = useCallback(
    (cycleId: string, causeId: string): VoteAttempt => {
      const prev = pending.current;
      const next =
        prev && prev.cycleId === cycleId && prev.causeId === causeId
          ? prev
          : newVoteAttempt(cycleId, causeId);
      pending.current = next;
      return next;
    },
    [],
  );

  const handleOutcome = async (
    outcome: VoteOutcome,
    attempt: VoteAttempt,
    card: PledgeCauseCardView,
  ) => {
    switch (outcome.kind) {
      case 'success': {
        pending.current = null;
        const params = await confirmationParamsAfterVote(
          getPledgeClient(),
          outcome,
          state,
        );
        setChosen(null);
        navigation.replace('MirrorPledgeVoteConfirmation', params);
        return;
      }
      case 'rejected':
        pending.current = null;
        setChosen(null);
        setNotice(outcome.message);
        await refresh().catch(() => undefined);
        return;
      case 'disabled':
        setChosen(null);
        navigation.replace('TheMirrorPledge');
        return;
      case 'failed':
        setChosen(null);
        navigation.navigate('MirrorPledgeVoteError', {
          ...attempt,
          causeName: card.name,
        });
    }
  };

  const onConfirm = () => {
    const card = chosen;
    const voteCycleId = view?.cycleId;
    if (submitting || !card || !voteCycleId || !view?.canVote) return;
    const attempt = attemptFor(voteCycleId, card.causeId);
    submit(attempt, outcome => handleOutcome(outcome, attempt, card)).catch(
      reportVoteFlowError,
    );
  };

  let content: React.ReactNode;
  if (view) {
    content = (
      <>
        <View style={styles.heading}>
          <Text style={styles.title}>{view.title}</Text>
          <Text style={styles.subtitle}>{view.subtitle}</Text>
          {notice && (
            <Text style={styles.notice} accessibilityRole="alert">
              {notice}
            </Text>
          )}
        </View>
        <CauseList
          cards={view.cards}
          canVote={view.canVote}
          onVote={card => {
            setNotice(null);
            setChosen(card);
          }}
        />
      </>
    );
  } else if (error && !loading && !disabled) {
    content = (
      <View style={styles.heading}>
        <Text style={styles.subtitle}>{LEDGER_COPY.loadError}</Text>
        <Button
          variant="primary"
          size="L"
          title={LEDGER_COPY.retry}
          onPress={() => {
            refresh().catch(() => undefined);
          }}
        />
      </View>
    );
  } else {
    content = (
      <ActivityIndicator
        testID="pledge-causes-loading"
        size="large"
        color={palette.gold.DEFAULT}
      />
    );
  }

  return (
    <PledgeScreenLayout
      testID="pledge-causes-scroll"
      contentStyle={styles.content}
    >
      {content}
      <VoteConfirmOverlay
        cause={chosen}
        submitting={submitting}
        onConfirm={onConfirm}
        onBack={() => setChosen(null)}
      />
    </PledgeScreenLayout>
  );
};

export default MirrorPledgeCausesScreen;

const styles = StyleSheet.create<{
  content: ViewStyle;
  heading: ViewStyle;
  title: TextStyle;
  subtitle: TextStyle;
  notice: TextStyle;
  cards: ViewStyle;
  yourVote: TextStyle;
  footer: TextStyle;
}>({
  // Frame 498: gap 32, pb 20
  content: { gap: verticalScale(spacing.xxl) },
  // Frame 630: gap 8
  heading: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: verticalScale(spacing.xs),
  },
  // Heading M (Cormorant) 28/32, Paragraph-1, glow 10
  title: {
    fontFamily: fontFamily.heading,
    fontSize: moderateScale(fontSize['2xl']),
    fontWeight: fontWeight.regular,
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  // Body S 16/24 Paragraph-2
  subtitle: {
    fontFamily: fontFamily.body,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  // NEEDS DESIGN: inline refusal message. Body S Italic, Paragraph-1.
  notice: {
    marginTop: verticalScale(spacing.xs),
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
  },
  // Frame 532: gap 20
  cards: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: verticalScale(spacing.l),
  },
  // NEEDS DESIGN: marks the user's vote. Heading XS (Cormorant) 20/26 gold.
  yourVote: {
    fontFamily: fontFamily.heading,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.l),
    lineHeight: lineHeight.l,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
  },
  // Body XS 14/20 Paragraph-2 (8162:698)
  footer: {
    fontFamily: fontFamily.body,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.xs),
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
});
