// @visual-qa mirror-pledge-v2
/**
 * Mirror Pledge Ledger ("THE MIRROR PLEDGE"), reached from every Pledge
 * Home CTA. One layout, four Figma frames picked from GET /api/pledge/state
 * (see features/pledge/ledgerView.ts):
 *   voting open, not voted → 8162:700 (VIEW CAUSES → All Causes)
 *   vote counted          → 8182:3562 (BACK)
 *   before a cycle        → 8162:711 (GO HOME)
 *   results               → 8162:722 (GO HOME)
 *
 * The total is ledger.total_donated_cents; nothing is made up. Accepted
 * differences: flat dark background, no header bell.
 */

import { useNavigation } from '@react-navigation/native';
import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import DonationStatusIcon from '@assets/pledge/svg/donation-status-icon.svg';
import PartnerIcon from '@assets/pledge/svg/partner-hand-heart-icon.svg';
import Button from '@components/Button';
import {
  LEDGER_COPY,
  buildPledgeLedgerView,
  usePledgeState,
  type PledgeLedgerView,
} from '@features/pledge';
import PledgeCauseCard from '@features/pledge/components/PledgeCauseCard';
import PledgeRing from '@features/pledge/components/PledgeRing';
import PledgeScreenLayout from '@features/pledge/components/PledgeScreenLayout';
import {
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  moderateScale,
  palette,
  scale,
  spacing,
  textShadow,
  verticalScale,
} from '@theme';

/** Frame 498 gap: 37 (700 / 711 / 3562), 32 (722). */
const COLUMN_GAP = 37;
const RESULTS_GAP = 32;
const ROW_ICON_SIZE = 44;

type Nav = {
  navigate: (r: string) => void;
  replace: (r: string) => void;
  goBack: () => void;
};

const InfoRow = ({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) => (
  <View style={styles.row}>
    {icon}
    <View style={styles.rowText}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  </View>
);

const WinnerBlock = ({
  winner,
}: {
  winner: NonNullable<PledgeLedgerView['winner']>;
}) => (
  <>
    <Text style={styles.winnerTitle}>{winner.title}</Text>
    <View style={styles.rows}>
      {winner.partnerName && (
        <InfoRow
          icon={
            <PartnerIcon
              width={scale(ROW_ICON_SIZE)}
              height={scale(ROW_ICON_SIZE)}
            />
          }
          label={LEDGER_COPY.partnerLabel}
          value={winner.partnerName}
        />
      )}
      <InfoRow
        icon={
          <DonationStatusIcon
            width={scale(ROW_ICON_SIZE)}
            height={scale(ROW_ICON_SIZE)}
          />
        }
        label={LEDGER_COPY.statusLabel}
        value={winner.status}
      />
    </View>
  </>
);

const LedgerBody = ({
  view,
  onCta,
}: {
  view: PledgeLedgerView;
  onCta: () => void;
}) => (
  <>
    <PledgeRing
      size={view.ring}
      amount={view.amount}
      caption={view.showCaption ? LEDGER_COPY.ringCaption : null}
    />
    {view.statusLine && (
      <View style={styles.votedGroup}>
        <Text style={styles.statusLine}>{view.statusLine}</Text>
        {view.voteCard && (
          <PledgeCauseCard
            causeId={view.voteCard.causeId}
            name={view.voteCard.name}
            partnerName={view.voteCard.partnerName}
            testID="pledge-ledger-vote-card"
          />
        )}
      </View>
    )}
    {view.message && <Text style={styles.message}>{view.message}</Text>}
    {view.winner && <WinnerBlock winner={view.winner} />}
    <Button
      variant="primary"
      size="L"
      title={view.cta.label}
      onPress={onCta}
      testID="pledge-ledger-cta"
    />
  </>
);

const MirrorPledgeLedgerScreen: React.FC = () => {
  const navigation = useNavigation() as unknown as Nav;
  const { state, loading, error, refresh } = usePledgeState();

  // Server says the feature is off for this user (stale flag): Coming Soon.
  const disabled = error?.code === 'feature_disabled';
  useEffect(() => {
    if (disabled) navigation.replace('TheMirrorPledge');
  }, [disabled, navigation]);

  const view = state ? buildPledgeLedgerView(state) : null;

  const onCta = () => {
    if (!view) return;
    switch (view.cta.action) {
      case 'causes':
        navigation.navigate('MirrorPledgeCauses');
        return;
      case 'back':
        navigation.goBack();
        return;
      case 'home':
        navigation.navigate('MirrorPledgeHome');
    }
  };

  let content: React.ReactNode;
  if (view) {
    content = <LedgerBody view={view} onCta={onCta} />;
  } else if (error && !loading && !disabled) {
    content = (
      <>
        <Text style={styles.statusLine}>{LEDGER_COPY.loadError}</Text>
        <Button
          variant="primary"
          size="L"
          title={LEDGER_COPY.retry}
          onPress={() => {
            refresh().catch(() => undefined);
          }}
        />
      </>
    );
  } else {
    content = (
      <ActivityIndicator
        testID="pledge-ledger-loading"
        size="large"
        color={palette.gold.DEFAULT}
      />
    );
  }

  const gap = view?.frame === '8162:722' ? RESULTS_GAP : COLUMN_GAP;
  return (
    <PledgeScreenLayout
      testID="pledge-ledger-scroll"
      contentStyle={{ gap: verticalScale(gap) }}
    >
      <Text style={styles.title}>{LEDGER_COPY.title}</Text>
      {content}
    </PledgeScreenLayout>
  );
};

export default MirrorPledgeLedgerScreen;

const styles = StyleSheet.create<{
  title: TextStyle;
  message: TextStyle;
  votedGroup: ViewStyle;
  statusLine: TextStyle;
  winnerTitle: TextStyle;
  rows: ViewStyle;
  row: ViewStyle;
  rowText: ViewStyle;
  rowLabel: TextStyle;
  rowValue: TextStyle;
}>({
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
  // Body S 16/24 Paragraph-2 (8162:705 / 716)
  message: {
    alignSelf: 'stretch',
    fontFamily: fontFamily.body,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  // Frame 632: gap 24
  votedGroup: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: verticalScale(spacing.xl),
  },
  // Body M Italic 18/24 Paragraph-2 (8182:3567)
  statusLine: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.m),
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  // Heading S (Cormorant) 24/28 Paragraph-1 (8162:727)
  winnerTitle: {
    fontFamily: fontFamily.heading,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.xl),
    lineHeight: lineHeight.l,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
  },
  // Frame 629: gap 24, px 8
  rows: {
    alignSelf: 'stretch',
    paddingHorizontal: scale(spacing.xs),
    gap: verticalScale(spacing.xl),
  },
  // Frame 623 / 628: icon 44 + text, gap 16
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(spacing.m),
  },
  rowText: { flex: 1, gap: verticalScale(spacing.xs) },
  // Body S Light 16/24 white
  rowLabel: {
    fontFamily: fontFamily.bodyLight,
    fontWeight: fontWeight.light,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.neutral.white,
    textAlign: 'center',
  },
  // Body M Medium 18/24 white
  rowValue: {
    fontFamily: fontFamily.bodyMedium,
    fontWeight: fontWeight.medium,
    fontSize: moderateScale(fontSize.m),
    lineHeight: lineHeight.m,
    color: palette.neutral.white,
    textAlign: 'center',
  },
});
