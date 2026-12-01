import {
  displayMotifUpper,
  LANDING,
} from '@features/reflection-room/copy/strings';
import { useJourney } from '@features/reflection-room/state/JourneyContext';
import type { MotifId } from '@features/reflection-room/types/ids';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  fontFamily,
  fontSize,
  lineHeight,
  spacing,
  textShadow,
  theme,
} from '@theme';
import type { RootStackParamList } from '@types';
import React from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { MOTIF_SVG } from '@assets/motifs-icons/MotifIconAssets';
import BackgroundWrapper from '@components/BackgroundWrapper';
import LogoHeader from '@components/LogoHeader';
import GlassCta from '@features/reflection-room/components/GlassCta';

const { width: screenWidth, height: screenHeight } = Dimensions.get('screen');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Figma 7128:10042 / 7938:2883 copy.
const CORE_SUBHEAD = 'See it. Choose what comes next.';
const CORE_RESET_NOTE =
  'Your Reflection Room results will be reset every 24 hours. You can retake the Reflection Room quiz to arrive at a new set of results depending on your emotional state.';


function motifSvgFor(motifId: MotifId | undefined) {
  if (!motifId) return MOTIF_SVG.spiral;
  return MOTIF_SVG[motifId] ?? MOTIF_SVG[motifId.replace('_', '-')] ?? MOTIF_SVG.spiral;
}

const ReflectionRoomCoreScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { motif } = useJourney();
  const motifId = motif?.motif_id;
  const motifName = motifId ? displayMotifUpper(motifId) : LANDING.eyebrow;

  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <LogoHeader />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Frame 494 (7128:10039): VERTICAL, gap 28, 345w */}
          <View style={styles.content}>
            {/* 7128:10041 — Heading M, glow */}
            <Text style={styles.title} accessibilityRole="header">
              REFLECTION ROOM
            </Text>
            {/* 7128:10042 — Body S, paragraph-2 */}
            <Text style={styles.subtitle}>{CORE_SUBHEAD}</Text>

            {/* 7128:10043 — 160×160 motif, tappable → Echo Signature */}
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('ReflectionRoomEchoSignature' as never)
              }
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${motifName}. View Signature`}
            >
              <SvgXml xml={motifSvgFor(motifId)} width={160} height={160} />
            </TouchableOpacity>

            {/* 7128:10044 — Body M Italic, paragraph-1, 325w */}
            <Text style={styles.tapHint}>
              Tap on motif to view your current Echo Signature.
            </Text>

            {/* Frame 123 (7128:10045): 245w, gap 16 */}
            <View style={styles.buttonsContainer}>
              <GlassCta
                label="OPEN ECHO MAP"
                accessibilityLabel="Open Echo Map"
                fullWidth
                onPress={() =>
                  navigation.navigate('ReflectionRoomEchoMap' as never)
                }
              />
              <GlassCta
                label="MIRROR MOMENT"
                accessibilityLabel="Mirror Moment"
                fullWidth
                onPress={() =>
                  navigation.navigate('ReflectionRoomMirrorMoment' as never)
                }
              />
            </View>
          </View>

          {/* 7938:2883 — Body S Italic, paragraph-2 */}
          <Text style={styles.resetNote}>{CORE_RESET_NOTE}</Text>
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default ReflectionRoomCoreScreen;

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  // Frame 578 (7128:10037): VERTICAL, gap 40 below the header, 345w column.
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: Math.max(20, (screenWidth - 345) / 2),
    // Figma: 40 below the 52px header; LogoHeader already pads 12 below.
    paddingTop: spacing.xxxl - spacing.s,
    paddingBottom: Math.max(40, screenHeight * 0.05),
    gap: spacing.xxxl,
  },
  content: {
    width: '100%',
    alignItems: 'center',
    gap: 28,
  },
  // Heading M (Cormorant): 2XL 28 / XL 32, paragraph-1, Glow Drop Shadow.
  title: {
    alignSelf: 'stretch',
    fontFamily: theme.typography.fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  // Body S: 16 / 24, paragraph-2.
  subtitle: {
    alignSelf: 'stretch',
    fontFamily: theme.typography.fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
  // Body M Italic: 18 / 24, paragraph-1, 325w.
  tapHint: {
    width: 325,
    maxWidth: '100%',
    fontFamily: fontFamily.bodyItalic,
    fontSize: fontSize.m,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
  },
  buttonsContainer: {
    width: 245,
    gap: spacing.m,
    alignItems: 'stretch',
  },
  // Body S Italic: 16 / 24, paragraph-2.
  resetNote: {
    alignSelf: 'stretch',
    fontFamily: fontFamily.bodyItalic,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
});
