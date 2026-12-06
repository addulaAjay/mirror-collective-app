/**
 * EchoSignatureCard (rr-1.1): the one recognition card (handoff V1.1 §9).
 *  - family + trend (or Building history) + the snapshot's reflection line
 *  - no practice CTA: the card is not a button (§9 "July correction")
 *  - trend sets the accent colour; Building history is neutral grey
 *  - accessible text announces family, trend/Building history and intensity (§14)
 */

import { render } from '@testing-library/react-native';
import React from 'react';

(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

import EchoSignatureCard from '../components/EchoSignatureCard';
import { trendColor } from '../components/trendColors';
import firstObservation from '../v11/__fixtures__/first_observation.json';
import fourMixed from '../v11/__fixtures__/four_mixed.json';
import { parseSnapshot } from '../v11/parseSnapshot';
import type { LoopV11 } from '../v11/types';

const [griefSoftening, overwhelmRising, pressureSteady] =
  parseSnapshot(fourMixed).loops;
const firstObserved = parseSnapshot(firstObservation).loops[0];

function accent(loop: LoopV11): unknown {
  const { getByTestId } = render(<EchoSignatureCard loop={loop} />);
  // StyleSheet.flatten is an identity mock in jest.setup; merge by hand.
  const style = [getByTestId('rr-signature-card').props.style].flat(Infinity);
  return Object.assign({}, ...style).borderLeftColor;
}

describe('EchoSignatureCard (rr-1.1)', () => {
  it('renders the family in uppercase and the trend with a "- " prefix', () => {
    const { getByText } = render(<EchoSignatureCard loop={overwhelmRising} />);
    expect(getByText('OVERWHELM')).toBeTruthy();
    expect(getByText('- Rising')).toBeTruthy();
  });

  it('renders the reflection line from the snapshot, not local copy', () => {
    const custom: LoopV11 = {
      ...pressureSteady,
      reflection_line: 'A line only the backend knows.',
    };
    const { getByText } = render(<EchoSignatureCard loop={custom} />);
    expect(getByText('A line only the backend knows.')).toBeTruthy();
  });

  it('shows Building history (never a trend) when trend_state is null', () => {
    const { getByText, queryByText } = render(
      <EchoSignatureCard loop={firstObserved} />,
    );
    expect(getByText('- Building history')).toBeTruthy();
    expect(queryByText(/Steady|Rising|Softening/)).toBeNull();
    expect(getByText(firstObserved.reflection_line)).toBeTruthy();
  });

  it('renders SELF-SILENCING with the canonical hyphen', () => {
    const loop: LoopV11 = { ...pressureSteady, loop_family: 'self_silencing' };
    const { getByText } = render(<EchoSignatureCard loop={loop} />);
    expect(getByText('SELF-SILENCING')).toBeTruthy();
  });

  it('is not a button and offers no practice', () => {
    const { getByTestId, queryByText, queryByRole } = render(
      <EchoSignatureCard loop={overwhelmRising} />,
    );
    expect(getByTestId('rr-signature-card').props.accessibilityRole).not.toBe(
      'button',
    );
    expect(queryByRole('button')).toBeNull();
    expect(queryByText(/practice/i)).toBeNull();
    // The Mirror Moment action label belongs to Moment, not the card.
    expect(queryByText(overwhelmRising.action_label)).toBeNull();
  });

  it('announces family, trend and intensity in its accessibility label', () => {
    const { getByTestId } = render(
      <EchoSignatureCard loop={overwhelmRising} />,
    );
    expect(getByTestId('rr-signature-card').props.accessibilityLabel).toBe(
      'Overwhelm, Rising, high intensity. Everything feels like too much at once—start with one breath.',
    );
  });

  it('announces Building history for a first-observed pattern', () => {
    const { getByTestId } = render(<EchoSignatureCard loop={firstObserved} />);
    expect(getByTestId('rr-signature-card').props.accessibilityLabel).toMatch(
      /^Overwhelm, Building history, medium intensity\. /,
    );
  });

  it('colours the accent by trend, and neutral grey for Building history', () => {
    expect(accent(overwhelmRising)).toBe(trendColor('rising'));
    expect(accent(pressureSteady)).toBe(trendColor('steady'));
    expect(accent(griefSoftening)).toBe(trendColor('softening'));
    expect(accent(firstObserved)).toBe(trendColor(null));
    const all = new Set([
      trendColor('rising'),
      trendColor('steady'),
      trendColor('softening'),
      trendColor(null),
    ]);
    expect(all.size).toBe(4);
  });
});
