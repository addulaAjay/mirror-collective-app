// @visual-qa reflection-room-launch
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useRef, useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import LogoHeader from '@components/LogoHeader';
import LandingArt from '@features/reflection-room/components/LandingArt';
import LandingFailState from '@features/reflection-room/components/LandingFailState';
import LandingInfoOverlay from '@features/reflection-room/components/LandingInfoOverlay';
import { RR_HEADER_GAP } from '@features/reflection-room/components/layout';
import RRInfoIcon from '@features/reflection-room/components/RRInfoIcon';
import { useLandingArtFit } from '@features/reflection-room/components/useLandingArtFit';
import { QUIZ_ENTRY } from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
import {
  type RoomEntry,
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
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';
import type { RootStackParamList } from '@types';

const { width: screenWidth } = Dimensions.get('screen');

// Figma 7128:3809 column gap. No spacing token at 36 (token gap: xxl=32,
// xxxl=40). Tightened in proportion on frames shorter than Figma's 852 (SE: 28)
// so the column — START included — fits without scrolling.
const ENTRY_GAP = Math.min(36, Math.round(verticalScale(36)));

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type LandingView = 'pending' | 'entry' | 'fail';

const ReflectionRoomLandingScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { setSession } = useJourney();
  // Handoff §9: a valid 24h motif session opens the room; otherwise entry.
  // Nothing renders until that check finishes, so returning users never
  // see the entry screen flash. An unreadable store shows Figma's fail state
  // (7128:10048) once; if TRY AGAIN fails too, the entry screen.
  const [view, setView] = useState<LandingView>('pending');
  const [retrying, setRetrying] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const { artHeight, onLayout, onContentSizeChange } = useLandingArtFit();
  // Bumped on every focus and blur: a check only applies while its focus
  // pass is current, so nothing lands after blur or unmount.
  const focusPass = useRef(0);
  // Synchronous guard: a second tap before the disabled state renders.
  const retryRunning = useRef(false);

  const applyEntry = useCallback(
    (entry: RoomEntry) => {
      if (entry.kind === 'room') {
        setSession({
          sessionId: entry.session.id,
          motif: toJourneyMotif(entry.session),
        });
        navigation.replace('ReflectionRoomCore');
      } else {
        setView('entry');
      }
    },
    [navigation, setSession],
  );

  useFocusEffect(
    useCallback(() => {
      // User story: the user lands on this page; the info pages open only
      // from the info icon (never as a first-run screen).
      const pass = ++focusPass.current;
      const current = () => pass === focusPass.current;
      // A retry cut off by blur never settles here; start enabled again.
      retryRunning.current = false;
      setRetrying(false);
      resolveRoomEntry(Date.now())
        .then(entry => {
          if (current()) applyEntry(entry);
        })
        .catch(() => {
          if (current()) setView('fail');
        });
      return () => {
        focusPass.current += 1;
      };
    }, [applyEntry]),
  );

  const retry = useCallback(() => {
    if (retryRunning.current) return;
    retryRunning.current = true;
    const pass = focusPass.current;
    const current = () => pass === focusPass.current;
    setRetrying(true);
    resolveRoomEntry(Date.now())
      .then(entry => {
        if (!current()) return;
        retryRunning.current = false;
        setRetrying(false);
        applyEntry(entry);
      })
      .catch(() => {
        // Second failure: behave like "no session" — no retry loop.
        if (!current()) return;
        retryRunning.current = false;
        setRetrying(false);
        setView('entry');
      });
  }, [applyEntry]);

  if (view === 'fail') {
    return <LandingFailState onRetry={retry} retrying={retrying} />;
  }

  if (view === 'pending') {
    return (
      <BackgroundWrapper style={styles.bg} scrollable>
        <View />
      </BackgroundWrapper>
    );
  }

  return (
    <BackgroundWrapper style={styles.bg} scrollable>
      <SafeAreaView style={styles.safe}>
        <LogoHeader showHomeButton />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onLayout={onLayout}
          onContentSizeChange={onContentSizeChange}
        >
          {/* Frame 600: 345x64, HORIZONTAL, pa=CENTER, ca=CENTER
              No back button. Title centered with info icon absolutely pinned right. */}
          <View style={styles.titleRow} testID="rr-landing-title-row">
            <Text
              style={styles.title}
              maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
            >
              REFLECTION ROOM
            </Text>
            {/* Frame 612: 24x64, vertically centered info icon */}
            <View style={styles.infoWrapper}>
              <TouchableOpacity
                onPress={() => setShowInfo(true)}
                accessibilityRole="button"
                accessibilityLabel="About Reflection Room"
              >
                <RRInfoIcon />
              </TouchableOpacity>
            </View>
          </View>

          {/* Frame 486: 317x300 archway, scaled down on short screens
              (landingFit.ts). */}
          <LandingArt height={artHeight} testID="rr-landing-art" />

          {/* Description: Inter 16 palette.gold.subtlest, 317w, centered */}
          <Text
            testID="rr-landing-body"
            style={styles.description}
            maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
          >
            {QUIZ_ENTRY.body}
          </Text>

          {/* START: Component 2 — 104x52, r=12, border=Border/Subtle 0.5 */}
          <TouchableOpacity
            style={styles.startButton}
            onPress={() => navigation.navigate('ReflectionRoomQuiz')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Start reflection"
          >
            <Text
              style={styles.startText}
              maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
            >
              START
            </Text>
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
    paddingTop: RR_HEADER_GAP,
    // Below START. The SafeAreaView already clears the home indicator.
    paddingBottom: spacing.xl,
    gap: ENTRY_GAP,
  },

  // Frame 600: 345x64, title centered, info icon absolute right. minHeight,
  // not a fixed (verticalScale) height: on the SE that came to 50pt, under the
  // title's two 32pt lines, and iOS clipped it to one line ("REFLECTION ROO").
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: CONTENT_WIDTH,
    minHeight: 64,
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
