/**
 * Shared practice overlay, Figma 7128:8861 / 8871 / 8880 (Figma wins over
 * the V1.1 handoff for the Reflection Room, Product 2026-12-13):
 * "TWO MINUTE PRACTICE", the chosen option's action label as the title, the
 * steps verbatim, and DONE as the only visible control. Leaving without
 * completing is invisible: scrim tap, the VoiceOver escape gesture and
 * Android back. Every way out is blocked while the completion saves.
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { BackHandler } from 'react-native';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';
(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

import PracticeOverlay, {
  practiceTitle,
  stepAccessibilityLabel,
  type PracticeOverlayProps,
} from '../components/PracticeOverlay';
import { mockPracticeFor } from '../v11/mockPractices';
import type { PracticeV11 } from '../v11/types';

const BOX_BREATH: PracticeV11 = {
  id: 'breath_box_4',
  title: 'Box breath',
  type: 'breath',
  duration_sec: 60,
  steps: ['Inhale 4 -- Hold 4', 'Exhale 4 -- Hold 4', 'Repeat twice'],
};

function renderOverlay(over: Partial<PracticeOverlayProps> = {}) {
  const props: PracticeOverlayProps = {
    family: 'pressure',
    practice: mockPracticeFor('pressure', 'rising'),
    actionLabel: 'Ease Pressure',
    saving: false,
    failed: false,
    onDone: jest.fn(),
    onClose: jest.fn(),
    ...over,
  };
  render(<PracticeOverlay {...props} />);
  return props;
}

/** The handler the overlay last registered for the Android back button. */
function lastBackHandler(): () => boolean {
  const calls = (BackHandler.addEventListener as jest.Mock).mock.calls;
  return calls[calls.length - 1][1] as () => boolean;
}

describe('PracticeOverlay (Figma 7128:8861)', () => {
  it('shows TWO MINUTE PRACTICE, the action label and every step, with no duration line or timer', () => {
    renderOverlay();
    expect(screen.getByText('TWO MINUTE PRACTICE')).toBeTruthy();
    expect(screen.getByText('Ease Pressure')).toBeTruthy();
    expect(screen.queryByText('Try a 2-min reset')).toBeNull();
    expect(screen.getByText('Inhale for 4.')).toBeTruthy();
    expect(screen.getByText('Exhale for 6.')).toBeTruthy();
    expect(screen.getByText('Repeat three more times.')).toBeTruthy();
    expect(screen.queryByText(/^About /)).toBeNull();
    expect(screen.queryByText(/^\d+:\d\d$/)).toBeNull();
  });

  it('keeps the header on one line with a bounded auto-fit (SE)', () => {
    renderOverlay();
    const header = screen.getByText('TWO MINUTE PRACTICE');
    expect(header.props.numberOfLines).toBe(1);
    expect(header.props.adjustsFontSizeToFit).toBe(true);
    expect(header.props.minimumFontScale).toBeGreaterThanOrEqual(0.8);
  });

  it('underlines the title, as Figma 7128:8861 / 8871 do', () => {
    renderOverlay();
    const style = Object.assign(
      {},
      ...[screen.getByText('Ease Pressure').props.style].flat(Infinity),
    );
    expect(style.textDecorationLine).toBe('underline');
  });

  it('falls back to the catalog title only when the action label is missing', () => {
    renderOverlay({ actionLabel: null });
    expect(screen.getByText('Try a 2-min reset')).toBeTruthy();
  });

  it('shows Figma step text verbatim and reads "--" as a comma', () => {
    renderOverlay({ practice: BOX_BREATH });
    const step = screen.getByText('Inhale 4 -- Hold 4');
    expect(step.props.accessibilityLabel).toBe('Inhale 4, Hold 4');
    expect(screen.getByText('Repeat twice').props.accessibilityLabel).toBe(
      'Repeat twice',
    );
  });

  it('has DONE only: no visible close and no helpful question', () => {
    renderOverlay();
    expect(screen.getByTestId('rr-practice-done')).toBeTruthy();
    expect(screen.queryByTestId('rr-practice-close')).toBeNull();
    expect(screen.queryByText('×')).toBeNull();
    expect(screen.queryByText(/helpful/i)).toBeNull();
    expect(screen.queryByText('Not really')).toBeNull();
  });

  it('Done calls back', () => {
    const props = renderOverlay();
    fireEvent.press(screen.getByTestId('rr-practice-done'));
    expect(props.onDone).toHaveBeenCalledTimes(1);
    expect(props.onClose).not.toHaveBeenCalled();
  });

  describe('invisible cancels', () => {
    it('a tap on the scrim outside the card closes', () => {
      const props = renderOverlay();
      const scrim = screen.getByTestId('rr-practice-scrim');
      // Decorative for screen readers: they use the escape gesture instead.
      expect(scrim.props.accessible).toBe(false);
      fireEvent.press(scrim);
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it('the VoiceOver escape gesture closes', () => {
      const props = renderOverlay();
      fireEvent(screen.getByTestId('rr-practice'), 'accessibilityEscape');
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it('Android back closes and is consumed', () => {
      const props = renderOverlay();
      expect(lastBackHandler()()).toBe(true);
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it('a failed save does not block leaving', () => {
      const props = renderOverlay({ failed: true });
      fireEvent.press(screen.getByTestId('rr-practice-scrim'));
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it('while saving, scrim, escape and Android back do nothing', () => {
      const props = renderOverlay({ saving: true });
      fireEvent.press(screen.getByTestId('rr-practice-scrim'));
      fireEvent(screen.getByTestId('rr-practice'), 'accessibilityEscape');
      // Still consumed, so back cannot leave the screen mid-save either.
      expect(lastBackHandler()()).toBe(true);
      expect(props.onClose).not.toHaveBeenCalled();
    });
  });

  it('while saving, Done is disabled and says so', () => {
    renderOverlay({ saving: true });
    expect(screen.getByText('Saving…')).toBeTruthy();
    expect(
      screen.getByTestId('rr-practice-done').props.accessibilityState.disabled,
    ).toBe(true);
  });

  it('a failed save says so, and Done retries', () => {
    const props = renderOverlay({ failed: true });
    expect(screen.getByText(/couldn’t save your practice/)).toBeTruthy();
    fireEvent.press(screen.getByTestId('rr-practice-done'));
    expect(props.onDone).toHaveBeenCalled();
  });
});

describe('practiceTitle', () => {
  it('title-cases the action label', () => {
    expect(practiceTitle('ease pressure', 'Box breath')).toBe('Ease Pressure');
    expect(practiceTitle('SOFTEN GRIEF', 'Box breath')).toBe('Soften Grief');
    expect(practiceTitle('Find Your Next Step', 'x')).toBe(
      'Find Your Next Step',
    );
  });

  it('uses the catalog title when the label is missing or blank', () => {
    expect(practiceTitle(null, 'Box breath')).toBe('Box breath');
    expect(practiceTitle('  ', 'Box breath')).toBe('Box breath');
  });
});

describe('stepAccessibilityLabel', () => {
  it('reads "--" as a comma', () => {
    expect(stepAccessibilityLabel('Inhale 4 -- Hold 4')).toBe(
      'Inhale 4, Hold 4',
    );
    expect(stepAccessibilityLabel('Inhale 4--Hold 4')).toBe('Inhale 4, Hold 4');
    expect(stepAccessibilityLabel('Inhale for 4.')).toBe('Inhale for 4.');
  });
});
