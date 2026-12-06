// @visual-qa reflection-room-mirror-moment
/**
 * Gold echo waveform with its glowing dot (Dev-Master 7128:8143 + 7128:8144),
 * shared by Mirror Moment and Practice Complete. Decorative: hidden from
 * screen readers.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { palette, radius, scale } from '@theme';

import {
  MOMENT_WAVE_DOT,
  MOMENT_WAVE_HEIGHT,
  MOMENT_WAVE_SVG,
  MOMENT_WAVE_WIDTH,
} from './momentArt';

const WIDTH = scale(MOMENT_WAVE_WIDTH);
const RATIO = WIDTH / MOMENT_WAVE_WIDTH;
const HEIGHT = MOMENT_WAVE_HEIGHT * RATIO;

const MomentWave: React.FC = () => (
  <View
    style={styles.wrap}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
  >
    <SvgXml xml={MOMENT_WAVE_SVG} width={WIDTH} height={HEIGHT} />
    <View style={styles.dot} pointerEvents="none" />
  </View>
);

export default MomentWave;

const DOT = MOMENT_WAVE_DOT.size;

const styles = StyleSheet.create({
  wrap: { width: WIDTH, height: HEIGHT, alignSelf: 'center' },
  // Figma 7128:8144: 15pt, 1pt #c59d5f edge, radial gold fill, gold glow 34.
  dot: {
    position: 'absolute',
    left: MOMENT_WAVE_DOT.x * RATIO - DOT / 2,
    top: MOMENT_WAVE_DOT.y * RATIO - DOT / 2,
    width: DOT,
    height: DOT,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: palette.gold.dark,
    backgroundColor: palette.gold.subtle,
    shadowColor: palette.gold.dark,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 6,
  },
});
