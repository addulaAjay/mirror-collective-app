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
 *  - Back button on Q1 returns to QuizEntry; later questions step back
 *    one question at a time.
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { MOTIF_SVG } from '@assets/motifs-icons/MotifIconAssets';
import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button';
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
  return (
    <View style={styles.wordList} accessibilityRole="radiogroup">
      {question.options.map(option => (
        <OptionButton
          key={option.value}
          label={option.label}
          selected={selectedValue === option.value}
          onPress={() => onSelect(option.value)}
          style={styles.wordChip}
          buttonStyle={styles.wordChipButton}
        />
      ))}
    </View>
  );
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
        const xml =
          MOTIF_SVG[option.motifKey] ??
          MOTIF_SVG[option.motifKey.replace('_', '-')] ??
          '';
        return (
          <Pressable
            key={option.value}
            onPress={() => onSelect(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={option.label}
            style={({ pressed }) => [
              styles.iconCell,
              pressed && styles.pressed,
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                isSelected && styles.iconCircleSelected,
              ]}
            >
              <SvgXml xml={xml} width={scale(84)} height={scale(84)} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

const ReflectionRoomQuizScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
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

  return (
    <BackgroundWrapper style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <LogoHeader showHomeButton />
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.progressWrap}>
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

const CHIP_WIDTH = scale(305);
const CHIP_HEIGHT = verticalScale(55);
const MOTIF_CIRCLE = scale(100);
const BACK_BOX = scale(44);

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.l,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  progressWrap: {
    width: '100%',
    alignItems: 'center',
    marginTop: spacing.xs,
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
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    rowGap: spacing.xl, // Figma 24
    columnGap: scale(40), // Figma 40 (no spacing token at 40)
  },
  iconCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: MOTIF_CIRCLE,
    height: MOTIF_CIRCLE,
    borderRadius: radius.full,
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleSelected: {
    borderColor: palette.gold.DEFAULT,
    borderWidth: borderWidth.regular,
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
    marginTop: spacing.xs,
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
