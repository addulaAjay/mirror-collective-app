// @visual-qa reflection-room-launch
/**
 * The landing archway (Figma Frame 486, 317 x 300): three arches and the
 * stairs, shared by the entry screen (7128:3809) and the fail state
 * (7128:10048). Short screens shrink it as a unit (landingFit.ts). Layer sizes
 * are scaled directly — a transform-scaled wrapper stopped drags that started
 * on the art from scrolling the page.
 */
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { LANDING_ART_HEIGHT, LANDING_ART_WIDTH } from './landingFit';

/**
 * Frame 486 layers, back to front, in Figma points: size and the left edge's
 * offset from the frame's centre line. All sit on the frame's bottom edge.
 */
const ART_LAYERS = [
  {
    key: 'arch-1',
    source: require('@assets/reflection-room-arch-1.png'),
    width: 263,
    height: 300,
    dx: -131.5,
  },
  {
    key: 'arch-2',
    source: require('@assets/reflection-room-arch-2.png'),
    width: 238,
    height: 282,
    dx: -119,
  },
  {
    key: 'stairs',
    source: require('@assets/reflection-room-stairs.png'),
    width: 183,
    height: 172,
    dx: -76.5,
  },
  {
    key: 'arch-3',
    source: require('@assets/reflection-room-arch-3.png'),
    width: 213,
    height: 265,
    dx: -106.5,
  },
] as const;

type ArtLayer = (typeof ART_LAYERS)[number];

/** A layer's absolute box at art scale `k` (1 = Figma size). */
const artLayerStyle = (layer: ArtLayer, k: number) => ({
  position: 'absolute' as const,
  bottom: 0,
  width: layer.width * k,
  height: layer.height * k,
  left: LANDING_ART_WIDTH / 2 + layer.dx * k,
});

export interface LandingArtProps {
  /** Rendered height; the layers scale by height / 300. */
  height: number;
  testID?: string;
}

const LandingArt: React.FC<LandingArtProps> = ({ height, testID }) => (
  <View testID={testID} style={[styles.container, { height }]}>
    {ART_LAYERS.map(layer => (
      <Image
        key={layer.key}
        source={layer.source}
        style={artLayerStyle(layer, height / LANDING_ART_HEIGHT)}
        resizeMode="contain"
      />
    ))}
  </View>
);

export default LandingArt;

const styles = StyleSheet.create({
  container: {
    width: LANDING_ART_WIDTH,
    height: LANDING_ART_HEIGHT,
    position: 'relative',
  },
});
