// @visual-qa mirror-pledge-v2
/**
 * Mirror Pledge Home (V2) — the Pledge feature's own home screen, reached
 * from the side menu and the Talk to Mirror tile when
 * features.mirror_pledge_enabled is on. The app's landing screen is unchanged.
 *
 * Dev-Master V2 8162:688. One layout, four Figma frames picked by the server
 * phase (see features/pledge/homeView.ts):
 *   upcoming / no_cycle   → 8162:3159
 *   voting_open           → 8162:755  (not voted)  · 8162:1074 (voted)
 *   voting_closed/results → 8162:1395
 *
 * Accepted differences: the flat dark BackgroundWrapper instead of Figma's
 * starfield, and no header bell (not built yet).
 */

import { useNavigation } from '@react-navigation/native';
import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import GoldenHandHeartSvg from '@assets/pledge/golden-hand-heart.svg';
import GlassCard from '@components/_internal/GlassCard';
import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button';
import LogoHeader from '@components/LogoHeader';
import {
  HOME_COPY,
  buildPledgeHomeView,
  usePledgeState,
  type PledgeHomeView,
} from '@features/pledge';
import {
  borderWidth,
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  moderateScale,
  palette,
  radius,
  scale,
  spacing,
  textShadow,
  verticalScale,
} from '@theme';

// Figma: the art is a 207×206 slot (8162:3466); the exported SVG (255×252)
// includes the glow, which overhangs the slot by these insets.
const ART_W = 255;
const ART_H = 252;
const SLOT_W = 207;
const SLOT_H = 206;
const ART_INSET = { top: 37, left: 33, right: 15, bottom: 15 };
const ART_SCALE = scale(SLOT_W) / SLOT_W;

// Footer slot keeps two lines of room so the column keeps Figma's rhythm in
// the frames whose (deferred) notify footer is not shown.
const FOOTER_MIN_HEIGHT = lineHeight.m * 2;

type Nav = { navigate: (r: string) => void; replace: (r: string) => void };

const Illustration = () => (
  <View style={styles.artSlot}>
    <GoldenHandHeartSvg
      testID="pledge-illustration"
      width={ART_W * ART_SCALE}
      height={ART_H * ART_SCALE}
      style={styles.art}
    />
  </View>
);

const HomeBody = ({
  view,
  onCta,
}: {
  view: PledgeHomeView;
  onCta: () => void;
}) => (
  <>
    {view.showIntro && (
      <View style={styles.introGroup}>
        <Text style={styles.body}>{HOME_COPY.body}</Text>
        <Text style={styles.tagline}>{HOME_COPY.tagline}</Text>
      </View>
    )}
    {view.statusLine && (
      <Text style={styles.statusLine}>{view.statusLine}</Text>
    )}
    {view.card && (
      <GlassCard borderRadius={radius.m} padding={0} style={styles.card}>
        {view.card.lead && (
          <Text style={styles.cardLead}>{view.card.lead}</Text>
        )}
        <Text
          style={[
            styles.cardTitle,
            view.card.lead === null && styles.cardTitleGold,
          ]}
        >
          {view.card.title}
        </Text>
        {view.card.note && (
          <Text style={styles.cardLead}>{view.card.note}</Text>
        )}
      </GlassCard>
    )}
    <Button
      variant="primary"
      size="L"
      title={view.cta.label}
      onPress={onCta}
      testID="pledge-home-cta"
    />
    <View style={styles.footer}>
      {view.footer.map(line => (
        <Text key={line} style={styles.footerText}>
          {line}
        </Text>
      ))}
    </View>
  </>
);

const MirrorPledgeHomeScreen: React.FC = () => {
  const navigation = useNavigation() as unknown as Nav;
  const insets = useSafeAreaInsets();
  const { state, loading, error, refresh } = usePledgeState();

  // The server is the authority: if it says the feature is off for this
  // user (stale flag), show Coming Soon instead.
  const disabled = error?.code === 'feature_disabled';
  useEffect(() => {
    if (disabled) navigation.replace('TheMirrorPledge');
  }, [disabled, navigation]);

  const view = state ? buildPledgeHomeView(state) : null;

  let content: React.ReactNode;
  if (view) {
    content = (
      <HomeBody view={view} onCta={() => navigation.navigate(view.cta.route)} />
    );
  } else if (error && !loading && !disabled) {
    content = (
      <View style={styles.errorGroup}>
        <Text style={styles.statusLine}>{HOME_COPY.loadError}</Text>
        <Button
          variant="primary"
          size="L"
          title={HOME_COPY.retry}
          onPress={() => {
            refresh().catch(() => undefined);
          }}
        />
      </View>
    );
  } else {
    content = (
      <ActivityIndicator
        testID="pledge-home-loading"
        size="large"
        color={palette.gold.DEFAULT}
        style={styles.loader}
      />
    );
  }

  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <LogoHeader />
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + verticalScale(spacing.m) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>{HOME_COPY.title}</Text>
          <Illustration />
          {content}
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default MirrorPledgeHomeScreen;

const italicBody: TextStyle = {
  fontFamily: fontFamily.bodyItalic,
  fontStyle: 'italic',
  fontWeight: fontWeight.regular,
  textAlign: 'center',
};

const styles = StyleSheet.create<{
  bg: ViewStyle;
  safe: ViewStyle;
  scroll: ViewStyle;
  content: ViewStyle;
  title: TextStyle;
  artSlot: ViewStyle;
  art: ViewStyle;
  introGroup: ViewStyle;
  body: TextStyle;
  tagline: TextStyle;
  statusLine: TextStyle;
  card: ViewStyle;
  cardLead: TextStyle;
  cardTitle: TextStyle;
  cardTitleGold: TextStyle;
  footer: ViewStyle;
  footerText: TextStyle;
  errorGroup: ViewStyle;
  loader: ViewStyle;
}>({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent', width: '100%' },
  scroll: { flex: 1 },

  // Figma Frame 527: a 345-wide column (24 side margins), justify
  // space-between, starting a little below the header.
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: scale(345) + scale(spacing.xl) * 2,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(spacing.xl),
    paddingTop: verticalScale(spacing.xxl),
    gap: verticalScale(spacing.m),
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

  artSlot: {
    width: scale(SLOT_W),
    height: scale(SLOT_H),
  },
  art: {
    position: 'absolute',
    top: -ART_INSET.top * ART_SCALE,
    left: -ART_INSET.left * ART_SCALE,
  },

  // Frame 619: gap 24
  introGroup: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: verticalScale(spacing.xl),
  },
  // Body S 16/24 white
  body: {
    fontFamily: fontFamily.body,
    fontSize: moderateScale(fontSize.s),
    fontWeight: fontWeight.regular,
    lineHeight: lineHeight.m,
    color: palette.neutral.white,
    textAlign: 'center',
  },
  // Body S Italic 16/24 white
  tagline: {
    ...italicBody,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.neutral.white,
  },
  // Body M Italic 18/24 white (8162:1708)
  statusLine: {
    ...italicBody,
    fontSize: moderateScale(fontSize.m),
    lineHeight: lineHeight.m,
    color: palette.neutral.white,
  },

  // Frame 631: 0.25 border #9baac2, radius 16, pt16 pb20 px24, gap 20,
  // near-transparent fill.
  card: {
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.muted,
    paddingTop: verticalScale(spacing.m),
    paddingBottom: verticalScale(spacing.l),
    paddingHorizontal: scale(spacing.xl),
    gap: verticalScale(spacing.l),
  },
  // Body M Italic 18/24 white
  cardLead: {
    ...italicBody,
    fontSize: moderateScale(fontSize.m),
    lineHeight: lineHeight.m,
    color: palette.neutral.white,
  },
  // Heading S (Cormorant) 24/28 white (1074) or Paragraph-1 gold (1395)
  cardTitle: {
    fontFamily: fontFamily.heading,
    fontSize: moderateScale(fontSize.xl),
    fontWeight: fontWeight.regular,
    lineHeight: lineHeight.l,
    color: palette.neutral.white,
    textAlign: 'center',
  },
  cardTitleGold: { color: palette.gold.DEFAULT },

  footer: {
    alignSelf: 'stretch',
    minHeight: FOOTER_MIN_HEIGHT,
    justifyContent: 'flex-start',
  },
  // Body S Italic 16/24, Inverse Paragraph-2
  footerText: {
    ...italicBody,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.navy.light,
  },

  errorGroup: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: verticalScale(spacing.xl),
  },
  loader: { flex: 1 },
});
