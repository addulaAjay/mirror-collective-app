/**
 * Shared practice overlay (handoff V1.1 §9, §12): title, instructions,
 * Done / Close, optional Helpful. Done is voluntary — no timer, no "two
 * minute" claim — and saving disables Done and Helpful.
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';
(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

import PracticeOverlay, {
  durationLabel,
  type PracticeOverlayProps,
} from '../components/PracticeOverlay';
import { mockPracticeFor } from '../v11/mockPractices';

function renderOverlay(over: Partial<PracticeOverlayProps> = {}) {
  const props: PracticeOverlayProps = {
    family: 'pressure',
    practice: mockPracticeFor('pressure', 'rising'),
    helpful: null,
    onHelpful: jest.fn(),
    saving: false,
    failed: false,
    onDone: jest.fn(),
    onClose: jest.fn(),
    ...over,
  };
  render(<PracticeOverlay {...props} />);
  return props;
}

describe('PracticeOverlay (rr-1.1)', () => {
  it('shows the practice title, every step and an estimate, with no timer', () => {
    renderOverlay();
    expect(screen.getByText('YOUR PRACTICE')).toBeTruthy();
    expect(screen.getByText('Try a 2-min reset')).toBeTruthy();
    expect(screen.getByText('Inhale for 4.')).toBeTruthy();
    expect(screen.getByText('Exhale for 6.')).toBeTruthy();
    expect(screen.getByText('Repeat three more times.')).toBeTruthy();
    expect(screen.getByText('About 90 seconds')).toBeTruthy();
    expect(screen.queryByText(/^\d+:\d\d$/)).toBeNull();
    expect(screen.queryByText(/TWO MINUTE/)).toBeNull();
  });

  it('Done and Close call back', () => {
    const props = renderOverlay();
    fireEvent.press(screen.getByTestId('rr-practice-done'));
    fireEvent.press(screen.getByTestId('rr-practice-close'));
    expect(props.onDone).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('Helpful is optional; tapping the chosen answer again clears it', () => {
    const props = renderOverlay({ helpful: true });
    const yes = screen.getByTestId('rr-practice-helpful-yes');
    expect(yes.props.accessibilityState.selected).toBe(true);
    fireEvent.press(yes);
    fireEvent.press(screen.getByTestId('rr-practice-helpful-no'));
    expect(props.onHelpful).toHaveBeenNthCalledWith(1, null);
    expect(props.onHelpful).toHaveBeenNthCalledWith(2, false);
  });

  it('while saving, Close is disabled and says so', () => {
    const props = renderOverlay({ saving: true });
    const close = screen.getByTestId('rr-practice-close');
    expect(close.props.accessibilityState.disabled).toBe(true);
    fireEvent.press(close);
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('Close is enabled when not saving, even after a failed save', () => {
    renderOverlay({ failed: true });
    expect(
      screen.getByTestId('rr-practice-close').props.accessibilityState.disabled,
    ).toBe(false);
  });

  it('while saving, Done and Helpful are disabled', () => {
    const props = renderOverlay({ saving: true });
    expect(screen.getByText('Saving…')).toBeTruthy();
    expect(
      screen.getByTestId('rr-practice-done').props.accessibilityState.disabled,
    ).toBe(true);
    fireEvent.press(screen.getByTestId('rr-practice-helpful-yes'));
    expect(props.onHelpful).not.toHaveBeenCalled();
  });

  it('a failed save says so, locks Helpful, and Done retries', () => {
    const props = renderOverlay({ failed: true, helpful: true });
    expect(screen.getByText(/couldn’t save your practice/)).toBeTruthy();
    fireEvent.press(screen.getByTestId('rr-practice-helpful-no'));
    expect(props.onHelpful).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId('rr-practice-done'));
    expect(props.onDone).toHaveBeenCalled();
  });
});

describe('durationLabel', () => {
  it('reads catalog seconds as an estimate', () => {
    expect(durationLabel(45)).toBe('About 45 seconds');
    expect(durationLabel(60)).toBe('About 1 minute');
    expect(durationLabel(90)).toBe('About 90 seconds');
    expect(durationLabel(120)).toBe('About 2 minutes');
  });
});
