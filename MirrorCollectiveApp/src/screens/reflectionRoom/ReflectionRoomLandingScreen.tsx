// @visual-qa reflection-room-launch
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import LogoHeader from '@components/LogoHeader';
import LandingInfoOverlay from '@features/reflection-room/components/LandingInfoOverlay';
import { QUIZ_ENTRY } from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
import {
  resolveRoomEntry,
  toJourneyMotif,
} from '@features/reflection-room/v11/roomEntry';
import {
  borderWidth,
  palette,
  radius,
  spacing,
  textShadow,
  theme,
  verticalScale,
} from '@theme';
import type { RootStackParamList } from '@types';

const { width: screenWidth, height: screenHeight } = Dimensions.get('screen');

// Figma 7128:3809 column gap. No spacing token at 36 (token gap: xxl=32, xxxl=40).
const ENTRY_GAP = 36;

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const ReflectionRoomLandingScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { setSession } = useJourney();
  // Handoff §9: a valid 24h motif session opens the room; otherwise entry.
  // Nothing renders until that check finishes, so returning users never
  // see the entry screen flash.
  const [entryReady, setEntryReady] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  useFocusEffect(
    useCallback(() => {
      // User story: the user lands on this page; the info pages open only
      // from the info icon (never as a first-run screen).
      let active = true;
      resolveRoomEntry(Date.now())
        .then(entry => {
          if (!active) return;
          if (entry.kind === 'room') {
            setSession({
              sessionId: entry.session.id,
              motif: toJourneyMotif(entry.session),
            });
            navigation.replace('ReflectionRoomCore');
          } else {
            setEntryReady(true);
          }
        })
        .catch(() => {
          // Unreadable storage behaves like "no session": show entry.
          if (active) setEntryReady(true);
        });
      return () => {
        active = false;
      };
    }, [navigation, setSession]),
  );

  if (!entryReady) {
    return (
      <BackgroundWrapper style={styles.bg}>
        <View />
      </BackgroundWrapper>
    );
  }

  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <LogoHeader showHomeButton />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Frame 600: 345x64, HORIZONTAL, pa=CENTER, ca=CENTER
              No back button. Title centered with info icon absolutely pinned right. */}
          <View style={styles.titleRow}>
            <Text style={styles.title}>REFLECTION ROOM</Text>
            {/* Frame 612: 24x64, vertically centered info icon */}
            <View style={styles.infoWrapper}>
              <TouchableOpacity
                onPress={() => setShowInfo(true)}
                accessibilityRole="button"
                accessibilityLabel="About Reflection Room"
              >
                <Image
                  source={require('@assets/rr-info-icon.png')}
                  style={styles.infoIcon}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Frame 486: 317x300 archway illustration */}
          <View style={styles.imageContainer}>
            <Image
              source={require('@assets/reflection-room-arch-1.png')}
              style={styles.archLayer1}
              resizeMode="contain"
            />
            <Image
              source={require('@assets/reflection-room-arch-2.png')}
              style={styles.archLayer2}
              resizeMode="contain"
            />
            <Image
              source={require('@assets/reflection-room-stairs.png')}
              style={styles.stairsImage}
              resizeMode="contain"
            />
            <Image
              source={require('@assets/reflection-room-arch-3.png')}
              style={styles.archLayer3}
              resizeMode="contain"
            />
          </View>

          {/* Description: Inter 16 palette.gold.subtlest, 317w, centered */}
          <Text style={styles.description}>{QUIZ_ENTRY.body}</Text>

          {/* START: Component 2 — 104x52, r=12, border=Border/Subtle 0.5 */}
          <TouchableOpacity
            style={styles.startButton}
            onPress={() => navigation.navigate('ReflectionRoomQuiz')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Start reflection"
          >
            <Text style={styles.startText}>START</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
      <LandingInfoOverlay
        visible={showInfo}
        onClose={() => setShowInfo(false)}
      />
    </BackgroundWrapper>
  );
};

export default ReflectionRoomLandingScreen;

const CONTENT_WIDTH = Math.min(screenWidth - 40, 345);

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  // Figma 7128:3809: VERTICAL, gap 36, 24px sides, 40 below the header.
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    paddingBottom: Math.max(40, screenHeight * 0.05),
    gap: ENTRY_GAP,
  },

  // Frame 600: 345x64, title centered, info icon absolute right
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: CONTENT_WIDTH,
    height: verticalScale(64),
  },
  // Title: Figma Heading M (Cormorant) — 2XL=28 / lineHeight XL=32, gold,
  // 217w fixed forces the 2-line "REFLECTION ROOM" wrap, centered in row.
  // (theme.typography sizes are offset one step: Figma 2XL -> sizes['3xl'].)
  title: {
    fontFamily: theme.typography.fontFamily.heading,
    fontSize: theme.typography.sizes['3xl'],
    fontWeight: theme.typography.weights.regular,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    lineHeight: theme.typography.lineHeights['2xl'],
    width: 217,
  },
  // Figma 7128:3813: 24 wide, top-aligned with 8 padding (sits on the
  // title's first line, not the middle of the two lines).
  infoWrapper: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 24,
    paddingVertical: spacing.xs,
    alignItems: 'center',
  },
  infoIcon: {
    width: 24,
    height: 24,
  },

  // Frame 486: 317x300
  imageContainer: {
    width: 317,
    height: 300,
    position: 'relative',
  },
  archLayer1: {
    position: 'absolute',
    width: 263,
    height: 300,
    bottom: 0,
    left: '50%',
    transform: [{ translateX: -131.5 }],
  },
  archLayer2: {
    position: 'absolute',
    width: 238,
    height: 282,
    bottom: 0,
    left: '50%',
    transform: [{ translateX: -119 }],
  },
  archLayer3: {
    position: 'absolute',
    width: 213,
    height: 265,
    bottom: 0,
    left: '50%',
    transform: [{ translateX: -106.5 }],
  },
  stairsImage: {
    position: 'absolute',
    bottom: 0,
    left: '50%',
    transform: [{ translateX: -76.5 }],
    width: 183,
    height: 172,
  },

  // Description: Inter 16 palette.gold.subtlest, 317w, centered
  description: {
    fontFamily: theme.typography.fontFamily.body,
    fontSize: theme.typography.sizes.base,
    fontWeight: theme.typography.weights.regular,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
    lineHeight: theme.typography.lineHeights.lg,
    width: 317,
  },

  // START: Figma 7128:3830 (Component 2) — r=16 (Radius/M), padding 16/12,
  // border Border/Subtle 0.5.
  startButton: {
    borderRadius: radius.m,
    borderWidth: borderWidth.thin,
    borderColor: theme.colors.border.subtle,
    backgroundColor: palette.neutral.transparent,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
  },
  // Text button label: Figma Heading S (Cormorant) — XL=24 / 28, gold, with
  // the 9px warm text glow.
  startText: {
    fontFamily: theme.typography.fontFamily.heading,
    fontSize: theme.typography.sizes['2xl'],
    lineHeight: theme.typography.sizes['3xl'],
    fontWeight: theme.typography.weights.regular,
    color: theme.colors.text.paragraph1,
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
});
