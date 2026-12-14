// @visual-qa mirror-pledge-v2
/**
 * Shared frame for the Mirror Pledge A2 screens (Ledger, All Causes, vote
 * confirmation, vote error): flat dark background (accepted difference vs
 * Figma's starfield), LogoHeader without the bell (not built), and a
 * scrolling 345-wide column with the same top offset as Pledge Home (iOS
 * status bar + header already place it a little lower than Figma, P5).
 */

import React from 'react';
import {
  ScrollView,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import LogoHeader from '@components/LogoHeader';
import { scale, spacing, verticalScale } from '@theme';

/** Figma content column width (393 frame − 2 × 24 margins). */
export const PLEDGE_COLUMN_WIDTH = 345;

interface PledgeScreenLayoutProps {
  children: React.ReactNode;
  /** Extra styles for the scroll content (gap, paddingTop…). */
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export default function PledgeScreenLayout({
  children,
  contentStyle,
  testID,
}: PledgeScreenLayoutProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <LogoHeader />
        <ScrollView
          testID={testID}
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + verticalScale(spacing.xl) },
            contentStyle,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent', width: '100%' },
  scroll: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: scale(PLEDGE_COLUMN_WIDTH) + scale(spacing.xl) * 2,
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(spacing.xl),
    paddingTop: verticalScale(spacing.xxl),
  },
});
