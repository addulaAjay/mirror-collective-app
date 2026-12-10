// @visual-qa reflection-room-launch
// ImageOptionButton.tsx
import React from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { MOTIF_SVG } from '@assets/motifs-icons/MotifIconAssets';
import { palette, scale } from '@theme';

export type ImageOptionSymbol = 'star' | 'brick' | 'spiral' | 'mirror';

const SYMBOL_MOTIF_MAP: Record<ImageOptionSymbol, string> = {
  star: 'burst',
  brick: 'blocks',
  spiral: 'waves',
  mirror: 'mirror',
};

interface Props {
  /** Archetype quiz symbols. Ignored when motifKey is given. */
  symbolType?: ImageOptionSymbol;
  /** Any MOTIF_SVG key (Reflection Room Q3 uses the motif icons). */
  motifKey?: string;
  selected: boolean;
  onPress: () => void;
  /** Circle diameter in px. Default: Figma 203:2425 (120, scaled). */
  size?: number;
  accessibilityLabel?: string;
  /**
   * Glyph size as a fraction of the circle. Default 0.8. Reflection Room Q3
   * passes a per-motif value so each glyph matches its Figma art box.
   */
  glyphScale?: number;
}

const DEFAULT_GLYPH_SCALE = 0.8;

// Figma 203:2425 — 120×120 circle. Use scale() so on smaller devices the
// circle shrinks proportionally and the 2×2 grid still fits inside the
// scaled grid container (otherwise items wrap into a single column).
const SIZE = scale(120);

const resolveSvg = (motifKey?: string, symbolType?: ImageOptionSymbol) => {
  const key = motifKey ?? (symbolType ? SYMBOL_MOTIF_MAP[symbolType] : '');
  return MOTIF_SVG[key] ?? MOTIF_SVG[key.replace(/_/g, '-')] ?? null;
};

const ImageOptionButton = ({
  symbolType,
  motifKey,
  selected,
  onPress,
  size = SIZE,
  accessibilityLabel,
  glyphScale = DEFAULT_GLYPH_SCALE,
}: Props) => {
  const svg = resolveSvg(motifKey, symbolType);
  const glyph = `${Math.round(glyphScale * 100)}%`;
  const box = { width: size, height: size };
  const circle = { ...box, borderRadius: size / 2 };
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={[styles.touchable, box]}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel}
    >
      <View style={[styles.container, box, selected && styles.selected]}>
        <View
          testID="image-option-background"
          style={[
            styles.background,
            circle,
            selected && styles.selectedBackground,
            selected && circle,
          ]}
        />
        <View style={styles.symbolWrapper}>
          {svg ? <SvgXml xml={svg} width={glyph} height={glyph} /> : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default ImageOptionButton;

const styles = StyleSheet.create({
  touchable: {
    width: SIZE,
    height: SIZE,
  },
  container: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  symbolWrapper: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  background: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: 'transparent',
    borderWidth: 0.5, // bumped from 0.25 for retina visibility
    borderColor: palette.navy.muted,
    shadowColor: 'rgba(0, 0, 0, 0.29)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 5,
  },
  selectedBackground: {
    borderRadius: SIZE / 2,
    // Figma dual shadow: drop + warm glow
    shadowColor: palette.neutral.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 19,
    elevation: 0,
    boxShadow: '0 0 24px 4px rgba(242, 226, 177, 0.50)',
  },
  selected: {
    // Selected state styling slot — currently using selectedBackground
    // for the visible halo. Reserved for future highlight effects.
  },
});
