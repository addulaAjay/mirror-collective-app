// @visual-qa mirror-pledge-v2
/**
 * Cause card — Figma Component 8 / Open state (8162:2403), used on All
 * Causes (8162:689, with description and VOTE FOR THIS CAUSE) and on the
 * Ledger "vote counted" frame (8182:3562, without description or button).
 *
 * Card: 0.25 #9baac2 border, radius 16, padding 16/24/20/24, gap 20.
 * Header: cause icon + name (Cormorant 24/28, #fdfdf9). Description:
 * Inter 16/24 white. ✦ 25pt #f0d4a8. Partner: label Inter Light 14/20,
 * name Inter Medium 18/24, gap 8.
 *
 * The partner name is not underlined: Figma draws it as a link, but partner
 * links are deferred to v1.1, so nothing ships that looks tappable and isn't.
 */

import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import CauseIcon from '@components/CauseIcon';
import StarIcon from '@components/StarIcon';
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
  verticalScale,
} from '@theme';

import { pledgeCauseIcon } from '../causeIcon';
import { CAUSES_COPY } from '../copy';

const ICON_SIZE = 28;
const STAR_SIZE = 25;

interface PledgeCauseCardProps {
  causeId: string;
  name: string;
  partnerName: string;
  /** Shown with a ✦ under it; omit (or null) to hide both. */
  description?: string | null;
  /** Show the ✦ divider even without a description. */
  showStar?: boolean;
  /** Button or marker under the partner block. */
  footer?: React.ReactNode;
  testID?: string;
}

export default function PledgeCauseCard({
  causeId,
  name,
  partnerName,
  description,
  showStar = false,
  footer,
  testID,
}: PledgeCauseCardProps): React.JSX.Element {
  const icon = pledgeCauseIcon(causeId);
  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.header}>
        {icon && <CauseIcon type={icon} size={scale(ICON_SIZE)} />}
        <Text style={styles.name}>{name}</Text>
      </View>
      {description ? (
        <Text style={styles.description}>{description}</Text>
      ) : null}
      {(description || showStar) && (
        <StarIcon
          width={scale(STAR_SIZE)}
          height={scale(STAR_SIZE)}
          color={palette.gold.glow}
        />
      )}
      <View style={styles.partner}>
        <Text style={styles.partnerLabel}>{CAUSES_COPY.partnerLabel}</Text>
        <Text style={styles.partnerName}>{partnerName}</Text>
      </View>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create<{
  card: ViewStyle;
  header: ViewStyle;
  name: TextStyle;
  description: TextStyle;
  partner: ViewStyle;
  partnerLabel: TextStyle;
  partnerName: TextStyle;
}>({
  card: {
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.muted,
    borderRadius: radius.m,
    paddingTop: verticalScale(spacing.m),
    paddingBottom: verticalScale(spacing.l),
    paddingHorizontal: scale(spacing.xl),
    gap: verticalScale(spacing.l),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scale(spacing.m),
  },
  // Heading S (Cormorant) 24/28, Paragraph-2, uppercase like Figma
  name: {
    flexShrink: 1,
    fontFamily: fontFamily.heading,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.xl),
    lineHeight: lineHeight.l,
    color: palette.gold.subtlest,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  // Body S 16/24 white
  description: {
    alignSelf: 'stretch',
    fontFamily: fontFamily.body,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.neutral.white,
    textAlign: 'center',
  },
  partner: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: verticalScale(spacing.xs),
  },
  // Body XS Light 14/20 white
  partnerLabel: {
    fontFamily: fontFamily.bodyLight,
    fontWeight: fontWeight.light,
    fontSize: moderateScale(fontSize.xs),
    lineHeight: lineHeight.s,
    color: palette.neutral.white,
    textAlign: 'center',
  },
  // Body M Medium 18/24 white
  partnerName: {
    fontFamily: fontFamily.bodyMedium,
    fontWeight: fontWeight.medium,
    fontSize: moderateScale(fontSize.m),
    lineHeight: lineHeight.m,
    color: palette.neutral.white,
    textAlign: 'center',
  },
});
