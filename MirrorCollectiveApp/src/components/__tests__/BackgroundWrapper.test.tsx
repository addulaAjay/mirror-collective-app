// @visual-qa none: unit test
import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import BackgroundWrapper from '@components/BackgroundWrapper';
import { palette } from '@theme';

type Style = Record<string, unknown>;
const flat = (style: unknown): Style =>
  Array.isArray(style)
    ? style.reduce<Style>((acc, s) => ({ ...acc, ...flat(s) }), {})
    : ((style || {}) as Style);

describe('BackgroundWrapper', () => {
  it('is the flat screen colour by default, with no starfield', () => {
    const { queryByTestId, getByText } = render(
      <BackgroundWrapper>
        <Text>child</Text>
      </BackgroundWrapper>,
    );
    expect(getByText('child')).toBeTruthy();
    expect(
      queryByTestId('bg-starfield', { includeHiddenElements: true }),
    ).toBeNull();
  });

  // Dev-Master 7128:9712 / 7128:7808 / 7128:8153: navy gradient, lighter at
  // the bottom, plus the star layer.
  it('starfield variant draws the Figma navy gradient and the star layer', () => {
    const { getByTestId, UNSAFE_getByType } = render(
      <BackgroundWrapper variant="starfield">
        <Text>child</Text>
      </BackgroundWrapper>,
    );
    const gradient = UNSAFE_getByType('LinearGradient' as never);
    expect(gradient.props.colors).toEqual([
      palette.navy.starfieldTop,
      palette.navy.DEFAULT,
    ]);
    expect(
      getByTestId('bg-starfield', { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it('keeps the screen colour on the container for the native-stack seam', () => {
    const { getByTestId } = render(
      <BackgroundWrapper variant="starfield" testID="bg">
        <Text>child</Text>
      </BackgroundWrapper>,
    );
    expect(flat(getByTestId('bg').props.style).backgroundColor).toBe(
      palette.navy.screen,
    );
  });
});
