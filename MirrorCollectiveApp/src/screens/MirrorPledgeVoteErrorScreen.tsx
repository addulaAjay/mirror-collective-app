// @visual-qa mirror-pledge-v2
/**
 * Mirror Pledge — "Your vote didn't go through" (Figma 8162:2048), shown
 * when the vote request failed without a server answer (network / unknown).
 *
 * TRY AGAIN re-sends the SAME attempt (same Idempotency-Key, from the route
 * params), disabled while in flight; the server replays a same-cause vote
 * as 200, so a retry after a lost response cannot count twice. (Figma's
 * prototype sends TRY AGAIN to the Ledger; retrying the submit is the
 * intent recorded in the plan.) A server refusal on retry replaces the
 * connection message with the specific one and hides TRY AGAIN.
 */

import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import Button from '@components/Button';
import {
  VOTE_COPY,
  confirmationParamsAfterVote,
  getPledgeClient,
  reportVoteFlowError,
  useVoteSubmit,
  type VoteAttempt,
  type VoteOutcome,
} from '@features/pledge';
import PledgeResultCard from '@features/pledge/components/PledgeResultCard';
import PledgeScreenLayout from '@features/pledge/components/PledgeScreenLayout';
import { scale, spacing, verticalScale } from '@theme';

export type VoteErrorParams = VoteAttempt & { causeName: string };

/** Frame 535: card → buttons gap 40; buttons gap 16, both 159 wide. */
const CARD_TO_BUTTONS_GAP = 40;
const TOP_OFFSET = 89;
const BUTTON_WIDTH = 159;

const MirrorPledgeVoteErrorScreen: React.FC = () => {
  const navigation = useNavigation() as unknown as {
    navigate: (r: string, p?: object) => void;
    replace: (r: string, p?: object) => void;
  };
  const route = useRoute() as { params: VoteErrorParams };
  const { cycleId, causeId, idempotencyKey } = route.params;
  const { submitting, submit } = useVoteSubmit();
  const [refusal, setRefusal] = useState<string | null>(null);

  const handle = async (outcome: VoteOutcome) => {
    switch (outcome.kind) {
      case 'success': {
        const params = await confirmationParamsAfterVote(
          getPledgeClient(),
          outcome,
          null,
        );
        navigation.replace('MirrorPledgeVoteConfirmation', params);
        return;
      }
      case 'rejected':
        setRefusal(outcome.message);
        return;
      case 'disabled':
        navigation.replace('TheMirrorPledge');
        return;
      case 'failed':
      // Stay: the same attempt can be retried again.
    }
  };

  const onRetry = () => {
    submit({ cycleId, causeId, idempotencyKey }, handle).catch(
      reportVoteFlowError,
    );
  };

  return (
    <PledgeScreenLayout contentStyle={styles.content}>
      <PledgeResultCard
        title={VOTE_COPY.sorry}
        lead={VOTE_COPY.didntGoThrough}
        lines={[{ text: refusal ?? VOTE_COPY.interrupted, tone: 'note' }]}
      />
      <View style={styles.buttons}>
        {refusal === null && (
          <Button
            variant="primary"
            size="L"
            title={VOTE_COPY.tryAgain}
            onPress={onRetry}
            disabled={submitting}
            testID="pledge-vote-retry"
            style={styles.button}
          />
        )}
        <Button
          variant="primary"
          size="L"
          title={VOTE_COPY.goHome}
          onPress={() => navigation.navigate('MirrorPledgeHome')}
          disabled={submitting}
          testID="pledge-vote-go-home"
          style={styles.button}
        />
      </View>
    </PledgeScreenLayout>
  );
};

export default MirrorPledgeVoteErrorScreen;

const styles = StyleSheet.create({
  content: {
    paddingTop: verticalScale(TOP_OFFSET),
    gap: verticalScale(CARD_TO_BUTTONS_GAP),
  },
  buttons: { alignItems: 'center', gap: verticalScale(spacing.m) },
  // Equal-width pair as in Figma; minWidth so a label never wraps.
  button: { minWidth: scale(BUTTON_WIDTH) },
});
