// @visual-qa reflection-room-entry
import React from 'react';
import {
  Image,
  Keyboard,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { palette } from '@theme';

export type BackgroundVariant = 'flat' | 'starfield';

interface BackgroundWrapperProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /**
   * Set true on screens with no text inputs (e.g. Terms & Conditions).
   * Skips the TouchableWithoutFeedback wrapper so it cannot intercept
   * scroll gestures on the ScrollView inside.
   */
  scrollable?: boolean;
  /**
   * 'flat' (default): the app's single flat fill.
   * 'starfield': the Reflection Room hub / Mirror Moment / completion look
   * (Dev-Master 7128:9712, 7128:7808, 7128:8153) — a navy gradient, lighter
   * at the bottom, with the exported star layer (group 7128:9713).
   */
  variant?: BackgroundVariant;
  testID?: string;
}

// Figma gradient handles run bottom → top: navy.DEFAULT at the bottom.
const STARFIELD_COLORS = [palette.navy.starfieldTop, palette.navy.DEFAULT];

/**
 * BackgroundWrapper - Centralized background component
 *
 * Wraps screen content with the app's flat dark background (palette.navy.screen,
 * #0c0f1a). The container always keeps that solid colour, so anything revealed
 * behind or beside a screen (nav container, native-stack transition seam,
 * pre-decode frame) matches it exactly. The starfield variant paints its
 * gradient and stars on top of that colour.
 */
const BackgroundWrapper: React.FC<BackgroundWrapperProps> = ({
  children,
  style,
  scrollable = false,
  variant = 'flat',
  testID,
}) => {
  const content = scrollable ? (
    // No TouchableWithoutFeedback — avoids stealing the initial touch
    // responder from nested ScrollViews (no keyboard to dismiss anyway)
    <View style={styles.inner}>{children}</View>
  ) : (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.inner}>{children}</View>
    </TouchableWithoutFeedback>
  );

  return (
    <View style={[styles.container, style]} testID={testID}>
      {variant === 'starfield' && (
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <LinearGradient
            colors={STARFIELD_COLORS}
            style={StyleSheet.absoluteFill}
          />
          <Image
            testID="bg-starfield"
            source={require('@assets/rr-starfield.png')}
            style={styles.stars}
            resizeMode="cover"
          />
        </View>
      )}
      {content}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.navy.screen,
  },
  inner: {
    flex: 1,
  },
  stars: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
});

export default BackgroundWrapper;
