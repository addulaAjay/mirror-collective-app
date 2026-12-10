// @visual-qa reflection-room-entry
/**
 * The four-arch "tuning" icons with their staggered entrance (Dev-Master
 * 7128:5624 on the quiz Loading screen, 7128:9561 on Mirror Moment loading).
 * Decorative: hidden from screen readers.
 *
 * Motion runs once, after the user's reduced-motion preference and the OS
 * setting are both known. With reduced motion the icons appear at once, fully
 * visible (handoff V1.1 §14). If the answer takes longer than MOTION_WAIT_MS,
 * reduced motion is assumed.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';

import { spacing } from '@theme';

import { useReflectionRoomPrefs } from '../state/useReflectionRoomPrefs';

const ICONS = [
  require('@assets/reflection-loading-icon-4.png'),
  require('@assets/reflection-loading-icon-1.png'),
  require('@assets/reflection-loading-icon-2.png'),
  require('@assets/reflection-loading-icon-3.png'),
];

const ICON_SIZE = 70;
const ICON_START_SCALE = 0.15;
const STAGGER_DELAY_MS = 400;
const ANIM_DURATION_MS = 500;
/**
 * Longest wait for the motion answer (user flags + OS setting). After it the
 * icons appear at once without animation, so a slow GET /me/preferences
 * never leaves the screen without icons.
 */
export const MOTION_WAIT_MS = 300;

const TuningIcons: React.FC = () => {
  const { reduced_motion, motion_known } = useReflectionRoomPrefs();
  const scales = useRef(
    ICONS.map(() => new Animated.Value(ICON_START_SCALE)),
  ).current;
  const opacities = useRef(ICONS.map(() => new Animated.Value(0))).current;

  const started = useRef(false);
  const [motionTimedOut, setMotionTimedOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setMotionTimedOut(true), MOTION_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (started.current) return;
    if (!motion_known && !motionTimedOut) return;
    started.current = true;
    if (reduced_motion || !motion_known) {
      scales.forEach(v => v.setValue(1));
      opacities.forEach(v => v.setValue(1));
      return;
    }
    const animations = ICONS.map((_, i) =>
      Animated.sequence([
        Animated.delay(i * STAGGER_DELAY_MS),
        Animated.parallel([
          Animated.spring(scales[i], {
            toValue: 1,
            friction: 5,
            tension: 60,
            useNativeDriver: true,
          }),
          Animated.timing(opacities[i], {
            toValue: 1,
            duration: ANIM_DURATION_MS,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    Animated.parallel(animations).start();
  }, [motion_known, motionTimedOut, opacities, reduced_motion, scales]);

  return (
    <View
      style={styles.row}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {ICONS.map((icon, i) => (
        <Animated.View
          key={i}
          testID="rr-loading-icon"
          style={[
            styles.iconContainer,
            { transform: [{ scale: scales[i] }], opacity: opacities[i] },
          ]}
        >
          <Image source={icon} style={styles.icon} resizeMode="contain" />
        </Animated.View>
      ))}
    </View>
  );
};

export default TuningIcons;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    // Figma: 20px gap between the tuning glyphs (node 7128:5624).
    gap: spacing.l,
  },
  iconContainer: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: '100%', height: '100%' },
});
