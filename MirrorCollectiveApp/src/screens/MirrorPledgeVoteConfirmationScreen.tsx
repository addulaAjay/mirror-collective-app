// @visual-qa mirror-pledge-v2
/**
 * Mirror Pledge — Vote confirmation (Figma 8162:2034), shown after a vote
 * is stored (201, a 200 replay, or 409 already_voted). When the server
 * already held a vote for another cause, a line says that vote stands.
 * GO HOME returns to Pledge Home, which refetches /state on focus and so
 * shows "vote counted".
 */

import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { StyleSheet } from 'react-native';

import Button from '@components/Button';
import { VOTE_COPY, type VoteConfirmationParams } from '@features/pledge';
import PledgeResultCard, {
  type PledgeResultLine,
} from '@features/pledge/components/PledgeResultCard';
import PledgeScreenLayout from '@features/pledge/components/PledgeScreenLayout';
import { verticalScale } from '@theme';

/** Frame 535: card → button gap 40; card top ~90pt under the header. */
const CARD_TO_BUTTON_GAP = 40;
const TOP_OFFSET = 89;

const MirrorPledgeVoteConfirmationScreen: React.FC = () => {
  const navigation = useNavigation() as unknown as {
    navigate: (r: string) => void;
  };
  const route = useRoute() as {
    params?: Partial<VoteConfirmationParams>;
  };
  const alreadyVotedFor = route.params?.alreadyVotedFor ?? null;

  const lines: PledgeResultLine[] = [
    ...(alreadyVotedFor
      ? [
          {
            text: VOTE_COPY.alreadyVotedFor(alreadyVotedFor),
            tone: 'body' as const,
          },
        ]
      : []),
    { text: VOTE_COPY.thanksBody, tone: 'body' },
    { text: VOTE_COPY.resultsLater, tone: 'note' },
  ];

  return (
    <PledgeScreenLayout contentStyle={styles.content}>
      <PledgeResultCard
        title={VOTE_COPY.thankYou}
        lead={VOTE_COPY.counted}
        lines={lines}
      />
      <Button
        variant="primary"
        size="L"
        title={VOTE_COPY.goHome}
        onPress={() => navigation.navigate('MirrorPledgeHome')}
        testID="pledge-vote-go-home"
      />
    </PledgeScreenLayout>
  );
};

export default MirrorPledgeVoteConfirmationScreen;

const styles = StyleSheet.create({
  content: {
    paddingTop: verticalScale(TOP_OFFSET),
    gap: verticalScale(CARD_TO_BUTTON_GAP),
  },
});
