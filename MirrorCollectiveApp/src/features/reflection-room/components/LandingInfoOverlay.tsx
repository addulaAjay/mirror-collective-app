// @visual-qa reflection-room-launch
/**
 * Reflection Room landing info overlay — opened only from the info icon
 * (Dev-Master user story: "User can learn more about Reflection Room by
 * selecting the info icon that opens an overlay of information").
 *
 * Figma: "Welcome to RR1" 7128:9701 and "Welcome to RR 3" 7128:9679.
 * Card 329 wide, 24 padding, 16 radius, Border/Subtle 0.25, gold glow
 * (15 blur, 3 spread, #F2E2B1 @ 30%). Content column gap 16; arrow 24 below.
 *
 * Not InfoOverlay: that card puts the close button in the title row and has
 * no subtitle or star divider; changing it would restyle the Echo Map and
 * Mirror Moment overlays.
 */
import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import ArrowBack from '@assets/reflection-room-launch/info-arrow-back.svg';
import ArrowForward from '@assets/reflection-room-launch/info-arrow-forward.svg';
import CloseIcon from '@assets/reflection-room-launch/info-close.svg';
import StarIcon from '@assets/reflection-room-launch/info-star.svg';
import GlassCard from '@components/_internal/GlassCard';
import {
  borderWidth,
  fontFamily,
  fontSize,
  lineHeight,
  modalColors,
  palette,
  radius,
  spacing,
  textShadow,
  theme,
} from '@theme';

import { LANDING_INFO_PAGES } from '../copy/strings';

const CARD_WIDTH = 329; // Figma frame width
const SCREEN_GUTTER = spacing.xl;
const CLOSE_SIZE = 20;
const ARROW_SIZE = 24;
const STAR_SIZE = 18;
const STAR_SVG_SIZE = 26; // star asset includes its 4px glow on each side

interface LandingInfoOverlayProps {
  visible: boolean;
  onClose: () => void;
}

const LandingInfoOverlay: React.FC<LandingInfoOverlayProps> = ({
  visible,
  onClose,
}) => {
  const [index, setIndex] = useState(0);

  // Always reopen on the first page.
  useEffect(() => {
    if (visible) setIndex(0);
  }, [visible]);

  const page = LANDING_INFO_PAGES[index];
  const isLast = index === LANDING_INFO_PAGES.length - 1;
  const cardWidth = Math.min(
    CARD_WIDTH,
    Dimensions.get('window').width - SCREEN_GUTTER * 2,
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {visible && (
        <View style={styles.root}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityLabel="Dismiss info"
          />
          <GlassCard
            padding={spacing.xl}
            borderRadius={radius.m}
            style={[styles.card, { width: cardWidth }]}
          >
            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
            >
              <View style={styles.closeRow}>
                <Pressable
                  onPress={onClose}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="Close info"
                >
                  <CloseIcon width={CLOSE_SIZE} height={CLOSE_SIZE} />
                </Pressable>
              </View>
              <Text style={styles.title} accessibilityRole="header">
                {page.title}
              </Text>
              {page.subtitle ? (
                <Text style={styles.subtitle}>{page.subtitle}</Text>
              ) : null}
              <View style={styles.star} accessibilityElementsHidden>
                <StarIcon width={STAR_SVG_SIZE} height={STAR_SVG_SIZE} />
              </View>
              <Text style={styles.body}>{page.body}</Text>
              {page.note ? <Text style={styles.note}>{page.note}</Text> : null}
              <Text style={styles.tagline}>{page.tagline}</Text>
            </ScrollView>
            <Pressable
              style={styles.arrow}
              onPress={() => setIndex(isLast ? index - 1 : index + 1)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={isLast ? 'Previous' : 'Next'}
            >
              {isLast ? (
                <ArrowBack width={ARROW_SIZE} height={ARROW_SIZE} />
              ) : (
                <ArrowForward width={ARROW_SIZE} height={ARROW_SIZE} />
              )}
            </Pressable>
          </GlassCard>
        </View>
      )}
    </Modal>
  );
};

export default LandingInfoOverlay;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: modalColors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    maxHeight: '85%',
    alignItems: 'center',
    gap: spacing.xl,
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.light, // Border/Subtle #a3b3cc
    // Figma "Background Blur" drop shadow: #F2E2B1 @ 30%, blur 15, spread 3.
    boxShadow: '0 0 15px 3px rgba(242, 226, 177, 0.30)',
  },
  content: {
    alignItems: 'center',
    gap: spacing.m,
  },
  closeRow: {
    alignSelf: 'stretch',
    alignItems: 'flex-end',
  },
  // Heading M (Cormorant) 28/32, paragraph-1, glow drop shadow.
  title: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  // Cormorant Italic 24 / 1.3, paragraph-2.
  subtitle: {
    fontFamily: fontFamily.headingItalic,
    fontStyle: 'italic',
    fontSize: fontSize.xl,
    lineHeight: Math.round(fontSize.xl * 1.3),
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
  star: {
    width: STAR_SIZE,
    height: STAR_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  // Body S: Inter 16/24, paragraph-2.
  body: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
  // Body S Italic: Inter Italic 16/24, paragraph-2.
  note: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
  // Body XS Italic: Inter Italic 14/20, paragraph-1.
  tagline: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
  },
  arrow: {
    width: ARROW_SIZE,
    height: ARROW_SIZE,
  },
});
