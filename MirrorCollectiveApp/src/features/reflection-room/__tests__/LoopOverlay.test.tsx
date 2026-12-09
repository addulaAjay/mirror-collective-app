/**
 * Echo Map detail overlay (rr-1.1, handoff V1.1 §9): family, trend or
 * Building history, the same reflection line as the Signature card, and the
 * intensity label. Dev-Master 7744:2750.
 */

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';

import LoopOverlay, { loopDetailLabel } from '../components/LoopOverlay';
import firstObservation from '../v11/__fixtures__/first_observation.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import { parseSnapshot } from '../v11/parseSnapshot';
import type { LoopV11 } from '../v11/types';

const loops = parseSnapshot(sixFamilies).loops;
const pressureRising = loops.find(l => l.loop_family === 'pressure') as LoopV11;
const buildingHistory = parseSnapshot(firstObservation).loops[0];

describe('LoopOverlay (Echo Map detail, rr-1.1)', () => {
  it('shows family, trend, the snapshot line and the intensity label', () => {
    const { getByText } = render(
      <LoopOverlay loop={pressureRising} onDismiss={() => {}} />,
    );
    expect(getByText('Pressure')).toBeTruthy();
    expect(getByText('Rising')).toBeTruthy();
    expect(getByText(pressureRising.reflection_line)).toBeTruthy();
    expect(getByText('HIGH INTENSITY')).toBeTruthy();
    expect(getByText('click anywhere to continue')).toBeTruthy();
  });

  it('shows Building history for a null trend, never a coerced trend', () => {
    const { getByText, queryByText } = render(
      <LoopOverlay loop={buildingHistory} onDismiss={() => {}} />,
    );
    expect(getByText('Building history')).toBeTruthy();
    expect(queryByText('Steady')).toBeNull();
    expect(getByText('MEDIUM INTENSITY')).toBeTruthy();
    expect(getByText(buildingHistory.reflection_line)).toBeTruthy();
  });

  it('announces family, trend and intensity in text (§14)', () => {
    expect(loopDetailLabel(buildingHistory)).toBe(
      `Overwhelm, Building history, medium intensity. ${buildingHistory.reflection_line} Tap anywhere to continue.`,
    );
  });

  it('dismisses on tap', () => {
    const onDismiss = jest.fn();
    const { getByLabelText } = render(
      <LoopOverlay loop={pressureRising} onDismiss={onDismiss} />,
    );
    fireEvent.press(getByLabelText(loopDetailLabel(pressureRising)));
    expect(onDismiss).toHaveBeenCalled();
  });
});
