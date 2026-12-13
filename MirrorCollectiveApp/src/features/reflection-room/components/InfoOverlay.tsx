// @visual-qa reflection-room-entry
/**
 * Reflection Room info overlay, opened from an "i" icon on Today's Motif,
 * Echo Signature, Echo Map and Mirror Moment.
 *
 * Dev-Master info cards (7959:2267, 7128:10394, 7128:10402, 7128:2361,
 * 7128:2369, 7961:2328, 7128:8835, 7128:8853), same card as the landing
 * overlay (LandingInfoOverlay):
 *   - 329 wide (345 for Motif / Intensity), 24 padding, 16 radius, Border/Subtle hairline, gold glow
 *     (15 blur, 3 spread, #F2E2B1 @ 30%); content column gap 16, arrow 24
 *     below the content.
 *   - close (20) top-right, then Heading M (Cormorant 28/32) with glow,
 *     optional star (18), optional Cormorant Italic 24 sub-line, Inter 16/24
 *     body (centred) and/or a left-aligned list, Inter Italic 14/20 footer.
 *   - list leads are trend-coloured (Echo Signature) or SemiBold (Intensity).
 *
 * Rendered inside the screen (not a Modal) so the screen can hide its own
 * content from screen readers while it is open.
 */

import React from 'react';
import {
  Dimensions,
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

import type { TrendState } from '../v11/types';

import { trendColor } from './trendColors';

export interface InfoListItem {
  /** Leading word(s): trend-coloured when `trend` is set, else SemiBold. */
  lead?: string;
  /** Rest of the line, after the lead. */
  text: string;
  trend?: TrendState;
  /** Prefix the line with an inline "• " (Echo Signature legend). */
  bullet?: boolean;
}

export interface InfoPage {
  header: string;
  /**
   * The header with Figma's forced line break (`\n`), for display only;
   * screen readers and tests still get `header`.
   */
  headerDisplay?: string;
  /** 345-wide card (Figma: Today's Motif, Intensity); others are 329. */
  wide?: boolean;
  /** Star divider under the header (Figma: only on some pages). */
  star?: boolean;
  /** Cormorant Italic sub-line, e.g. "Distance = strength right now". */
  subhead?: string;
  /** Centred body; `\n` for line breaks, `\n\n` between paragraphs. */
  body?: string;
  /** Left-aligned list under the body. */
  list?: readonly InfoListItem[];
  /** Figma bulleted list: "•" in a 24-wide marker column, hanging indent. */
  listMarkers?: boolean;
  /** No blank line between list items (Figma: Intensity, Mirror Moment 2). */
  compactList?: boolean;
  /** Italic footer line at the bottom of the card. */
  footer?: string;
  /**
   * Footer sits inside the content column (16 above it, Figma: Intensity)
   * instead of the card column (24 above it, the default).
   */
  footerTight?: boolean;
}

interface InfoOverlayProps {
  pages: readonly InfoPage[];
  initialIndex?: number;
  onDismiss: () => void;
}

const CARD_WIDTH = 329; // Figma info card width
const CARD_WIDTH_WIDE = 345; // Today's Motif and Intensity cards
const SCREEN_GUTTER = spacing.xl;
const CLOSE_SIZE = 20;
const ARROW_SIZE = 24;
const STAR_SIZE = 18;
const STAR_SVG_SIZE = 26; // star asset includes its 4px glow on each side
const MARKER_WIDTH = 24; // Figma bulleted-list indent

const ListLine: React.FC<{ item: InfoListItem; marker: boolean }> = ({
  item,
  marker,
}) => {
  const line = (
    <Text style={[styles.listItem, marker && styles.listItemFlex]}>
      {item.bullet ? '• ' : ''}
      {item.lead ? (
        <Text
          style={
            item.trend
              ? [styles.leadTrend, { color: trendColor(item.trend) }]
              : styles.leadBold
          }
        >
          {item.lead}
        </Text>
      ) : null}
      {item.lead ? ` ${item.text}` : item.text}
    </Text>
  );
  if (!marker) return line;
  return (
    <View style={styles.markerRow}>
      <Text
        style={[styles.listItem, styles.marker]}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        •
      </Text>
      {line}
    </View>
  );
};

const InfoOverlay: React.FC<InfoOverlayProps> = ({
  pages,
  initialIndex = 0,
  onDismiss,
}) => {
  const [index, setIndex] = React.useState(initialIndex);
  const page = pages[index];
  const isFirst = index === 0;
  const isLast = index === pages.length - 1;
  const cardWidth = Math.min(
    page.wide ? CARD_WIDTH_WIDE : CARD_WIDTH,
    Dimensions.get('window').width - SCREEN_GUTTER * 2,
  );

  return (
    <View
      style={styles.scrim}
      accessibilityViewIsModal
      onAccessibilityEscape={onDismiss}
    >
      {/* Tap-to-dismiss scrim is a SIBLING behind the card, never an
          ancestor of it: a Pressable around the card took the touch
          responder, so swipes never scrolled long copy (pitfall P10, iPhone
          SE Echo Map "WHAT IS INTENSITY?"). Taps on the card don't reach it.
          accessible={false}: screen readers close with the × (or the escape
          gesture). */}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onDismiss}
        accessible={false}
        testID="info-scrim"
      />
      {/* The height cap lives on this slot, a direct child of the
          full-screen scrim; on the card it resolved against a content-sized
          wrapper and clipped long copy. */}
      <View
        style={[styles.cardSlot, { width: cardWidth }]}
        testID="info-card-slot"
      >
        <GlassCard
          padding={spacing.xl}
          borderRadius={radius.m}
          style={styles.card}
        >
          <ScrollView
            testID="info-scroll"
            style={styles.scroll}
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <View style={styles.closeRow}>
              <Pressable
                onPress={onDismiss}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <CloseIcon width={CLOSE_SIZE} height={CLOSE_SIZE} />
              </Pressable>
            </View>
            <Text
              style={styles.header}
              accessibilityRole="header"
              accessibilityLabel={page.header}
            >
              {page.headerDisplay ?? page.header}
            </Text>
            {page.star ? (
              <View
                style={styles.star}
                testID="info-star"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <StarIcon width={STAR_SVG_SIZE} height={STAR_SVG_SIZE} />
              </View>
            ) : null}
            {page.subhead ? (
              <Text style={styles.subhead}>{page.subhead}</Text>
            ) : null}
            {/* Blank-line breaks become separate paragraphs, 16 apart like
                Figma's text nodes (7959:2273 / 7959:2274). */}
            {page.body
              ? page.body.split('\n\n').map(paragraph => (
                  <Text key={paragraph} style={styles.body}>
                    {paragraph}
                  </Text>
                ))
              : null}
            {page.list ? (
              <View
                style={[styles.list, page.compactList && styles.listCompact]}
              >
                {page.list.map(item => (
                  <ListLine
                    key={`${item.lead ?? ''}${item.text}`}
                    item={item}
                    marker={!!page.listMarkers}
                  />
                ))}
              </View>
            ) : null}
            {page.footer ? (
              <Text
                style={[
                  styles.footer,
                  !page.footerTight && styles.footerSpaced,
                ]}
              >
                {page.footer}
              </Text>
            ) : null}
          </ScrollView>

          {pages.length > 1 && (
            <View style={styles.navRow}>
              {!isFirst && (
                <Pressable
                  onPress={() => setIndex(i => Math.max(0, i - 1))}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="Previous"
                >
                  <ArrowBack width={ARROW_SIZE} height={ARROW_SIZE} />
                </Pressable>
              )}
              {!isLast && (
                <Pressable
                  onPress={() =>
                    setIndex(i => Math.min(pages.length - 1, i + 1))
                  }
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="Next"
                >
                  <ArrowForward width={ARROW_SIZE} height={ARROW_SIZE} />
                </Pressable>
              )}
            </View>
          )}
        </GlassCard>
      </View>
    </View>
  );
};

export default InfoOverlay;

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: modalColors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 60,
  },
  cardSlot: {
    maxHeight: '85%',
  },
  card: {
    flexShrink: 1,
    alignItems: 'center',
    gap: spacing.xl,
    borderWidth: borderWidth.hairline,
    borderColor: palette.navy.light, // Border/Subtle #a3b3cc
    // Figma "Background Blur" drop shadow: #F2E2B1 @ 30%, blur 15, spread 3.
    boxShadow: '0 0 15px 3px rgba(242, 226, 177, 0.30)',
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
    alignSelf: 'stretch',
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
  header: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight.xl,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
    textShadowColor: textShadow.glow.color,
    textShadowOffset: textShadow.glow.offset,
    textShadowRadius: textShadow.glow.radius,
  },
  star: {
    width: STAR_SIZE,
    height: STAR_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  // Cormorant Italic 24 / 1.3, paragraph-2.
  subhead: {
    fontFamily: fontFamily.headingItalic,
    fontStyle: 'italic',
    fontSize: fontSize.xl,
    lineHeight: Math.round(fontSize.xl * 1.3),
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
  // Body S: Inter 16/24, paragraph-2.
  body: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'center',
  },
  // Figma lists keep a blank line (24) between items.
  list: {
    alignSelf: 'stretch',
    gap: lineHeight.m,
  },
  listCompact: {
    gap: 0,
  },
  listItem: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.s,
    lineHeight: lineHeight.m,
    color: theme.colors.text.paragraph2,
    textAlign: 'left',
  },
  markerRow: {
    flexDirection: 'row',
  },
  marker: {
    width: MARKER_WIDTH,
    textAlign: 'center',
  },
  listItemFlex: {
    flex: 1,
  },
  leadTrend: {
    fontFamily: fontFamily.body,
  },
  leadBold: {
    fontFamily: fontFamily.bodySemiBold,
  },
  // Body XS Italic: Inter Italic 14/20, paragraph-1.
  footer: {
    fontFamily: fontFamily.bodyItalic,
    fontStyle: 'italic',
    fontSize: fontSize.xs,
    lineHeight: lineHeight.s,
    color: theme.colors.text.paragraph1,
    textAlign: 'center',
  },
  // Card gap (24) minus the content gap (16).
  footerSpaced: {
    marginTop: spacing.xl - spacing.m,
  },
  // Figma "Frame 614": back + forward arrows 24 apart.
  navRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
  },
});
