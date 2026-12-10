// @visual-qa none: unit test
import { render } from '@testing-library/react-native';
import React from 'react';

import ImageOptionButton from '@components/ImageOptionButton';
import { scale } from '@theme';

// The jest setup stubs StyleSheet.flatten as a pass-through.
type Style = Record<string, unknown>;
const flat = (style: unknown): Style =>
  Array.isArray(style)
    ? style.reduce<Style>((acc, s) => ({ ...acc, ...flat(s) }), {})
    : ((style || {}) as Style);

(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

// A hyphenated key with more than one hyphen, to check every `_` maps to `-`.
jest.mock('@assets/motifs-icons/MotifIconAssets', () => {
  const actual = jest.requireActual('@assets/motifs-icons/MotifIconAssets');
  return { MOTIF_SVG: { ...actual.MOTIF_SVG, 'two-part-key': '<svg/>' } };
});

function halo(selected: boolean, props: Record<string, unknown> = {}) {
  const { getByTestId } = render(
    <ImageOptionButton
      symbolType="star"
      selected={selected}
      onPress={() => {}}
      {...props}
    />,
  );
  return flat(getByTestId('image-option-background').props.style);
}

describe('ImageOptionButton', () => {
  it('selected shows the warm gold halo; unselected does not', () => {
    expect(halo(true).boxShadow).toBe('0 0 24px 4px rgba(242, 226, 177, 0.50)');
    expect(halo(false).boxShadow).toBeUndefined();
  });

  it('takes a motif icon and a size (used by Reflection Room Q3)', () => {
    const { getByLabelText, UNSAFE_getByType } = render(
      <ImageOptionButton
        motifKey="spiral"
        size={100}
        selected
        onPress={() => {}}
        accessibilityLabel="SPIRAL"
      />,
    );
    const button = getByLabelText('SPIRAL');
    expect(button.props.accessibilityState).toEqual({ selected: true });
    expect(flat(button.props.style).width).toBe(100);
    expect(UNSAFE_getByType('SvgXml' as never).props.xml).toBeTruthy();
  });

  it('draws the glyph at 80% of the circle by default', () => {
    const { UNSAFE_getByType } = render(
      <ImageOptionButton
        motifKey="spiral"
        size={100}
        selected={false}
        onPress={() => {}}
      />,
    );
    const svg = UNSAFE_getByType('SvgXml' as never);
    expect(svg.props.width).toBe('80%');
    expect(svg.props.height).toBe('80%');
  });

  it('takes a glyphScale so Q3 can match each Figma art box', () => {
    const { UNSAFE_getByType } = render(
      <ImageOptionButton
        motifKey="spiral"
        size={100}
        glyphScale={0.65}
        selected={false}
        onPress={() => {}}
      />,
    );
    const svg = UNSAFE_getByType('SvgXml' as never);
    expect(svg.props.width).toBe('65%');
    expect(svg.props.height).toBe('65%');
  });

  it('maps every underscore in a motif key to a hyphen', () => {
    const { UNSAFE_getByType } = render(
      <ImageOptionButton motifKey="two_part_key" selected onPress={() => {}} />,
    );
    expect(UNSAFE_getByType('SvgXml' as never).props.xml).toBe('<svg/>');
  });

  // Archetype quiz (QuizQuestionsScreen) path: symbolType only, default size.
  it.each(['star', 'brick', 'spiral', 'mirror'] as const)(
    'default path: %s symbol resolves an icon at the default 120 size',
    symbolType => {
      const { getByLabelText, UNSAFE_getByType } = render(
        <ImageOptionButton
          symbolType={symbolType}
          selected={false}
          onPress={() => {}}
          accessibilityLabel={symbolType}
        />,
      );
      expect(flat(getByLabelText(symbolType).props.style).width).toBe(
        scale(120),
      );
      expect(UNSAFE_getByType('SvgXml' as never).props.xml).toBeTruthy();
    },
  );
});
