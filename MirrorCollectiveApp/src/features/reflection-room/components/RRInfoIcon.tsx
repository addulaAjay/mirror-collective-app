// @visual-qa reflection-room-mirror-moment
/**
 * The Reflection Room info glyph (circled "i", 24pt, gold). One component so
 * Landing, Today's Motif and Mirror Moment draw the same art
 * (Dev-Master 7128:8142 / 7128:3809 info icon).
 */
import React from 'react';
import { Image, StyleSheet } from 'react-native';

import { theme } from '@theme';

const SIZE = 24;

const RRInfoIcon: React.FC = () => (
  <Image
    testID="rr-info-icon"
    source={require('@assets/rr-info-icon.png')}
    style={styles.icon}
    resizeMode="contain"
  />
);

export default RRInfoIcon;

const styles = StyleSheet.create({
  icon: {
    width: SIZE,
    height: SIZE,
    tintColor: theme.colors.text.paragraph1,
  },
});
