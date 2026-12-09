// @visual-qa reflection-room-echo-map
/**
 * Echo Map text legend (handoff V1.1 §9: "Always show a text legend").
 *
 *   ● Rising  ● Steady  ● Softening  ┅ Building history
 *   Closer to YOU = stronger right now
 *   Colour shows the trend, not how strong it is
 *
 * Always lists all four trend states, whichever families are on the map, so
 * the meaning of a colour never depends on the data. No Figma frame yet
 * (designer list in docs/visual-qa/reflection-room-echo-map.md).
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  borderWidth,
  fontFamily,
  fontSize,
  lineHeight,
  palette,
  spacing,
} from '@theme';

import { BUILDING_HISTORY, ECHO_MAP, toneMapLabel } from '../copy/strings';
import { TREND_STATES, type TrendState } from '../v11/types';

import { trendColor } from './trendColors';

interface LegendEntry {
  label: string;
  trend: TrendState | null;
}

const ENTRIES: readonly LegendEntry[] = [
  ...TREND_STATES.map(t => ({ label: toneMapLabel(t), trend: t })),
  { label: BUILDING_HISTORY, trend: null },
];

const LEGEND_LABEL = [
  `Legend. ${ENTRIES.map(e => e.label).join(', ')}.`,
  `${ECHO_MAP.legendDistance}.`,
  `${ECHO_MAP.legendColour}.`,
].join(' ');

const SWATCH = 10;

const EchoMapLegend: React.FC = () => (
  <View
    style={styles.legend}
    testID="rr-map-legend"
    accessible
    accessibilityLabel={LEGEND_LABEL}
  >
    <View style={styles.row}>
      {ENTRIES.map(e => (
        <View key={e.label} style={styles.entry}>
          <View
            style={[
              styles.swatch,
              e.trend === null
                ? [styles.swatchHistory, { borderColor: trendColor(null) }]
                : { backgroundColor: trendColor(e.trend) },
            ]}
          />
          <Text style={styles.entryText}>{e.label}</Text>
        </View>
      ))}
    </View>
    <Text style={styles.note}>{ECHO_MAP.legendDistance}</Text>
    <Text style={styles.note}>{ECHO_MAP.legendColour}</Text>
  </View>
);

export default EchoMapLegend;

const styles = StyleSheet.create({
  legend: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.xxs },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.s,
    rowGap: spacing.xxs,
  },
  entry: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2 },
  // Dashed ring, matching the dashed Building-history orbit.
  swatchHistory: {
    borderWidth: borderWidth.thick,
    borderStyle: 'dashed',
  },
  // Body XS 14/20.
  entryText: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.gold.subtlest,
  },
  note: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: palette.navy.light,
    textAlign: 'center',
  },
});
