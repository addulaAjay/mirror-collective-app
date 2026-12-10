// @visual-qa reflection-room-quiz
/**
 * Reflection Room — Quiz (4 questions, Dev-Master-File nodes 7128:3856 (Q1),
 * 7128:4201 (Q2), 7128:4545 (Q3), 7128:4971 (Q4)).
 *
 * Source: 03_UI_DEVELOPER_HANDOFF.md §12.4 (canonical prompts + footer
 * microcopy) + 01_BACKEND_IMPLEMENTATION_SPEC.md §5.1 (answer enums).
 *
 * Behavior:
 *  - Renders Q1..Q4 from the canonical questions data, in order.
 *  - Word questions show vertically-stacked glass chips. Q3 shows a
 *    motif-icon grid using the existing MOTIF_SVG asset map.
 *  - Footer microcopy switches between word and icon variants per spec.
 *  - Back button on Q1 returns to the Reflection Room landing screen;
 *    later questions step back one question at a time.
 *  - Final NEXT/FINISH navigates to ReflectionRoomLoading with the full
 *    QuizAnswers payload as a route param. Loading owns the API call.
 *
 * Presentation (verified on device — docs/visual-qa/reflection-room-quiz.md):
 *  - Word chips reuse OptionsButton (library chip 248:2655) at the Figma
 *    305×55 size; selected look is the same as the archetype quiz.
 *  - NEXT/FINISH reuses the library Button (primary, L), disabled until a
 *    choice is made — same as the archetype quiz.
 *  - Progress = currentIndex / (total − 1): Q1 0%, Q2 ⅓, Q3 ⅔, Q4 100%
 *    (read from the Component 7 variant on each Dev-Master frame).
 *  - Q3 motif grid: 100pt circles, 40 column gap, 24 row gap.
 *  - Header shows the home icon (Dev-Master header 7128:1707).
 */

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button';
import ImageOptionButton from '@components/ImageOptionButton';
import LogoHeader from '@components/LogoHeader';
import OptionButton from '@components/OptionsButton';
import ProgressBar from '@components/ProgressBar';
import type { QuizAnswers } from '@features/reflection-room/api/types';
import {
  QUIZ_QUESTIONS,
  isCompleteAnswers,
  type AnyQuestion,
  type PartialQuizAnswers,
} from '@features/reflection-room/data/quizQuestions';
import {
  borderWidth,
  fontFamily,
  fontSize,
  lineHeight,
  palette,
  radius,
  scale,
  spacing,
  textShadow,
  verticalScale,
} from '@theme';
import type { RootStackParamList } from '@types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface QuestionViewProps {
  question: AnyQuestion;
  selectedValue: string | undefined;
  onSelect: (value: string) => void;
}

const WordOptions: React.FC<QuestionViewProps> = ({
  question,
  selectedValue,
  onSelect,
}) => {
  if (question.type !== 'word') return null;
  // Figma Q4 chips are 58 tall; Q1/Q2 are 55.
  const chipStyle =
    question.id === 4 ? styles.wordChipButtonTall : styles.wordChipButton;
  return (
    <View style={styles.wordList} accessibilityRole="radiogroup">
      {question.options.map(option => (
        <OptionButton
          key={option.value}
          label={option.label}
          selected={selectedValue === option.value}
          onPress={() => onSelect(option.value)}
          style={styles.wordChip}
          buttonStyle={chipStyle}
        />
      ))}
    </View>
  );
};

/**
 * Q3 glyph art per motif, measured from the Figma art boxes in 7128:4545
 * (100pt circles). The MOTIF_SVG viewBoxes carry different amounts of empty
 * margin, so one flat ratio makes blocks/spiral too big and burst too small.
 * Q3 uses the bold-ring compass (7128:4895); the daily-motif frames keep the
 * fine-ring `compass`.
 */
const Q3_ART: Record<string, { key: string; glyphScale: number }> = {
  burst: { key: 'burst', glyphScale: 1.06 },
  blocks: { key: 'blocks', glyphScale: 0.6 },
  mirror: { key: 'mirror', glyphScale: 0.8 },
  compass: { key: 'compassRing', glyphScale: 0.65 },
  feather: { key: 'feather', glyphScale: 0.65 },
  spiral: { key: 'spiral', glyphScale: 0.65 },
};

const IconOptions: React.FC<QuestionViewProps> = ({
  question,
  selectedValue,
  onSelect,
}) => {
  if (question.type !== 'icon') return null;
  return (
    <View style={styles.iconGrid} accessibilityRole="radiogroup">
      {question.options.map(option => {
        const isSelected = selectedValue === option.value;
        const art = Q3_ART[option.motifKey];
        return (
          <ImageOptionButton
            key={option.value}
            motifKey={art?.key ?? option.motifKey}
            glyphScale={art?.glyphScale}
            size={MOTIF_CIRCLE}
            selected={isSelected}
            onPress={() => onSelect(option.value)}
            accessibilityLabel={option.label}
          />
        );
      })}
    </View>
  );
};

const ReflectionRoomQuizScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<PartialQuizAnswers>({});

  const question = QUIZ_QUESTIONS[currentIndex];
  const isLast = currentIndex === QUIZ_QUESTIONS.length - 1;
  const selectedValue = (answers as Record<string, string>)[`q${question.id}`];

  const select = (value: string) => {
    setAnswers(prev => ({ ...prev, [`q${question.id}`]: value }));
  };

  const goBack = () => {
    if (currentIndex === 0) {
      navigation.goBack();
      return;
    }
    setCurrentIndex(idx => idx - 1);
  };

  const goNext = () => {
    if (!selectedValue) return;
    if (isLast) {
      // All four answers must be set if we're on the final question and
      // it has a selected value (UI guarantees this through prior gating,
      // but we still type-narrow for the API call).
      if (!isCompleteAnswers(answers)) return;
      const payload: QuizAnswers = answers as QuizAnswers;
      navigation.replace('ReflectionRoomLoading', { answers: payload });
      return;
    }
    setCurrentIndex(idx => idx + 1);
  };

  // Figma: Q1 starts empty, the last question is full.
  const progress =
    QUIZ_QUESTIONS.length > 1 ? currentIndex / (QUIZ_QUESTIONS.length - 1) : 1;
  // Figma Frame 529: Q1/Q2 stack at 24, Q3/Q4 at 32.
  const roomyGap = question.id >= 3;

  return (
    <BackgroundWrapper style={styles.bg} scrollable>
      {/* The scroll runs to the screen bottom so NEXT/FINISH's glow is not cut
          off at the home-indicator inset; the inset is added as padding. */}
      <SafeAreaView style={styles.safe} edges={SAFE_EDGES}>
        <LogoHeader showHomeButton />
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            roomyGap && styles.scrollRoomy,
            { paddingBottom: insets.bottom + spacing.l },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[styles.progressWrap, !roomyGap && styles.progressWrapQ12]}
          >
            <ProgressBar progress={progress} width={scale(345)} />
          </View>

          <Text
            style={styles.prompt}
            accessibilityRole="header"
            accessibilityLabel={question.prompt}
          >
            {question.prompt}
          </Text>

          {question.type === 'word' ? (
            <WordOptions
              question={question}
              selectedValue={selectedValue}
              onSelect={select}
            />
          ) : (
            <IconOptions
              question={question}
              selectedValue={selectedValue}
              onSelect={select}
            />
          )}

          <Text style={styles.footer}>{question.footer}</Text>

          <View style={styles.navRow}>
            <Pressable
              onPress={goBack}
              accessibilityRole="button"
              accessibilityLabel="Back"
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.pressed,
              ]}
            >
              <Image
                source={require('@assets/back-arrow.png')}
                style={styles.arrow}
                resizeMode="contain"
              />
            </Pressable>

            <Button
              variant="primary"
              size="L"
              active={!!selectedValue}
              title={isLast ? 'FINISH' : 'NEXT'}
              accessibilityLabel={isLast ? 'Finish quiz' : 'Next question'}
              onPress={goNext}
              disabled={!selectedValue}
            />

            {/* Symmetric spacer mirroring the back box so NEXT stays centered
                (Figma node 7128:4178 — an equal-weight, contentless box). */}
            <View style={styles.navSpacer} accessibilityElementsHidden />
          </View>
        </ScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default ReflectionRoomQuizScreen;

const SAFE_EDGES = ['top', 'left', 'right'] as const;
const CHIP_WIDTH = scale(305);
const CHIP_HEIGHT = verticalScale(55);
const CHIP_HEIGHT_TALL = verticalScale(58); // Figma Q4 chips 7128:5303-5307
const MOTIF_CIRCLE = scale(100);
const BACK_BOX = scale(44);

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  scroll: {
    alignItems: 'center',
    // The ScrollView clips to its frame, so the progress glow (radius 12)
    // needs room inside the content. 12 (LogoHeader pad) + 12 (glow box above
    // the bar) + 20 = Figma's 44 from the header frame to the bar.
    paddingTop: spacing.l,
    paddingHorizontal: spacing.l,
    gap: spacing.xl,
  },
  scrollRoomy: {
    gap: spacing.xxl, // Figma Q3/Q4 Frame 529 gap 32
  },
  progressWrap: {
    width: '100%',
    alignItems: 'center',
  },
  // Figma Frame 530/531: 40 from the 10pt bar to the prompt. ProgressBar's
  // 29pt glow box adds ~9.5 below the bar, so Q3/Q4 (gap 32) already land at
  // ~40; Q1/Q2 (gap 24) need 8 more.
  progressWrapQ12: {
    marginBottom: spacing.xs,
  },
  prompt: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize.xl,
    lineHeight: lineHeight.l,
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    paddingHorizontal: spacing.s,
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  wordList: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: spacing.s,
    gap: spacing.m,
  },
  wordChip: {
    width: CHIP_WIDTH,
    maxWidth: '100%',
  },
  wordChipButton: {
    minHeight: CHIP_HEIGHT,
  },
  wordChipButtonTall: {
    minHeight: CHIP_HEIGHT_TALL,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    rowGap: spacing.xl, // Figma 24
    columnGap: scale(40), // Figma 40 (no spacing token at 40)
  },
  footer: {
    fontFamily: fontFamily.headingItalic,
    // iOS draws the PostScript italic upright without an explicit style.
    fontStyle: 'italic',
    fontSize: fontSize.l,
    lineHeight: lineHeight.m, // Figma 24
    maxWidth: scale(289),
    color: palette.navy.light,
    textAlign: 'center',
    paddingHorizontal: spacing.l,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: spacing.m,
  },
  backButton: {
    width: BACK_BOX,
    height: BACK_BOX,
    borderRadius: radius.s,
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.light,
    backgroundColor: palette.surface.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: {
    width: scale(20),
    height: scale(20),
    tintColor: palette.navy.light,
  },
  navSpacer: {
    width: BACK_BOX,
    height: BACK_BOX,
  },
  pressed: { opacity: 0.7 },
});
