// @visual-qa mirror-pledge-v2
/**
 * Result card — Frame 263 in Vote confirmation (8162:2034) and "Your vote
 * didn't go through" (8162:2048): 313 wide inside a 16pt inset, 0.25 #a3b3cc
 * border, radius 12, padding 24/16, gap 21, glow #e5d6b0 @30% blur 15.
 * Title Cormorant 28/32 gold; lead Cormorant Italic 24/30 white; ✦; lines
 * Inter Italic 16/24 (body #fdfdf9, note #a3b3cc).
 */

import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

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
  textShadow,
  verticalScale,
} from '@theme';

const STAR_SIZE = 25;
const CARD_GAP = 21;
const CARD_GLOW_RADIUS = 15;
const LEAD_LINE_HEIGHT = 30;

export interface PledgeResultLine {
  text: string;
  tone: 'body' | 'note';
}

interface PledgeResultCardProps {
  title: string;
  lead: string;
  lines: PledgeResultLine[];
}

export default function PledgeResultCard({
  title,
  lead,
  lines,
}: PledgeResultCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.lead}>{lead}</Text>
      <StarIcon
        width={scale(STAR_SIZE)}
        height={scale(STAR_SIZE)}
        color={palette.gold.glow}
      />
      {lines.map(line => (
        <Text
          key={line.text}
          style={[styles.line, line.tone === 'note' && styles.note]}
        >
          {line.text}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create<{
  card: ViewStyle;
  title: TextStyle;
  lead: TextStyle;
  line: TextStyle;
  note: TextStyle;
}>({
  card: {
    alignSelf: 'stretch',
    marginHorizontal: scale(spacing.m),
    alignItems: 'center',
    backgroundColor: palette.navy.screen,
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.light,
    borderRadius: radius.s,
    paddingVertical: verticalScale(spacing.xl),
    paddingHorizontal: scale(spacing.m),
    gap: verticalScale(CARD_GAP),
    shadowColor: palette.gold.warm,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: CARD_GLOW_RADIUS / 2,
  },
  // Heading M (Cormorant) 28/32 gold, glow
  title: {
    fontFamily: fontFamily.heading,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize['2xl']),
    lineHeight: lineHeight.xl,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  // Heading S Italic (Cormorant) 24/30 white
  lead: {
    fontFamily: fontFamily.headingItalic,
    fontStyle: 'italic',
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.xl),
    lineHeight: LEAD_LINE_HEIGHT,
    color: palette.neutral.white,
    textAlign: 'center',
  },
  // Body S Italic 16/24
  line: {
    alignSelf: 'stretch',
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.gold.subtlest,
    textAlign: 'center',
  },
  note: { color: palette.navy.light },
});
