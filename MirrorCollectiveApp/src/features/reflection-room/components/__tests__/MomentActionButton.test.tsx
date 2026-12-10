/**
 * Mirror Moment options must share one label size. Real rr-1.1 labels vary
 * in length (the transition and agency first-observed labels are much longer
 * than the overwhelm one); with a fixed 240pt button each label auto-shrank on its own,
 * so options in one list rendered at different sizes. The button now has a
 * 240pt minimum and stretches to the width of the options column.
 */

import { render, screen } from '@testing-library/react-native';
import React from 'react';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';

import MomentActionButton from '../MomentActionButton';

type Style = Record<string, unknown>;
/** The react-native jest mock has no working StyleSheet.flatten. */
const flatten = (style: unknown): Style =>
  Object.assign(
    {},
    ...[style].flat(Infinity).filter((s): s is Style => Boolean(s)),
  );

describe('MomentActionButton width', () => {
  it('has a minimum width instead of a fixed one, so it can grow with the column', () => {
    render(
      <MomentActionButton
        label="A much longer action label"
        selected={false}
        onPress={() => undefined}
        testID="opt"
      />,
    );
    const wrapper = screen.getByTestId('glow-opt');
    const style = flatten(wrapper.props.style);
    expect(style.width).toBeUndefined();
    expect(style.minWidth as number).toBeGreaterThan(0);
    expect(style.alignSelf).toBe('stretch');
  });
});
