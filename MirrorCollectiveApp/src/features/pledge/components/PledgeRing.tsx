// @visual-qa mirror-pledge-v2
/**
 * The Ledger's glowing gold ring with the donated total (Figma "Ellipse 768"
 * in 8162:700 / 711 (303pt) and 8182:3562 / 8162:722 (200pt)).
 *
 * Ring: 7pt inside stroke, vertical gradient #c59d5f → #e5d6b0 → #fdfdf9,
 * drop shadow #e5d6b0 blur 12. Amount: Cormorant SemiBold white, 112/136
 * (large) or 72/87 (small). Large adds the italic caption under it.
 */

import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import {
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  moderateScale,
  palette,
  scale,
  spacing,
  verticalScale,
} from '@theme';

export type PledgeRingSize = 'large' | 'small';

const RING = {
  large: { diameter: 303, amountSize: 112, amountLine: 136, amountWidth: 238 },
  small: { diameter: 200, amountSize: 72, amountLine: 87, amountWidth: 148 },
} as const;
const STROKE = 7;
const GLOW_RADIUS = 12;
/** Caption text box in Figma (8162:708): 198 wide. */
const CAPTION_WIDTH = 198;
/** Frame 533 gap between amount and caption. */
const CAPTION_GAP = 15;

interface PledgeRingProps {
  size: PledgeRingSize;
  /** Formatted total; null renders an empty ring (never a made-up number). */
  amount: string | null;
  caption?: string | null;
}

export default function PledgeRing({
  size,
  amount,
  caption,
}: PledgeRingProps): React.JSX.Element {
  const spec = RING[size];
  // The small ring (no caption) also scales with screen height, so the
  // voted / results frames keep their CTA above the fold on short phones
  // (iPhone SE). The large ring keeps width scaling for its caption.
  const d =
    size === 'small'
      ? Math.min(scale(spec.diameter), verticalScale(spec.diameter))
      : scale(spec.diameter);
  const k = d / scale(spec.diameter);
  const r = (d - STROKE) / 2;
  const gradientId = `pledge-ring-${size}`;
  return (
    <View
      testID={`pledge-ring-${size}`}
      style={[styles.ring, { width: d, height: d }]}
    >
      <Svg width={d} height={d} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={palette.gold.dark} />
            <Stop offset="0.5" stopColor={palette.gold.warm} />
            <Stop offset="1" stopColor={palette.gold.subtlest} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={d / 2}
          cy={d / 2}
          r={r}
          stroke={`url(#${gradientId})`}
          strokeWidth={STROKE}
          fill="none"
        />
      </Svg>
      {amount !== null && (
        <Text
          testID="pledge-ring-amount"
          style={[
            styles.amount,
            {
              width: scale(spec.amountWidth) * k,
              fontSize: moderateScale(spec.amountSize) * k,
              lineHeight: moderateScale(spec.amountLine) * k,
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {amount}
        </Text>
      )}
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create<{
  ring: ViewStyle;
  amount: TextStyle;
  caption: TextStyle;
}>({
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
    // No fill (bordered ring rule); the glow is drawn from the SVG stroke.
    shadowColor: palette.gold.warm,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: GLOW_RADIUS / 2,
  },
  amount: {
    fontFamily: fontFamily.headingSemiBold,
    fontWeight: fontWeight.semibold,
    color: palette.neutral.white,
    textAlign: 'center',
  },
  // Body S Italic 16/24, Inverse Paragraph-2
  caption: {
    width: scale(CAPTION_WIDTH),
    marginTop: verticalScale(CAPTION_GAP) - verticalScale(spacing.xxs),
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.s),
    lineHeight: lineHeight.m,
    color: palette.navy.light,
    textAlign: 'center',
  },
});
