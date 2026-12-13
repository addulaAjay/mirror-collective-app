/**
 * Vote confirm overlay (8162:2417): built from the app's shared popup parts
 * (BlurSurface backdrop, RR scrim, GlassCard) and keeps its dismiss rules —
 * the scrim closes it unless a vote is in flight, and the scrim is a sibling
 * behind the card, never its ancestor (pitfall P10).
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import BlurSurface from '@components/_internal/BlurSurface';
import GlassCard from '@components/_internal/GlassCard';
import { modalColors } from '@theme';

import VoteConfirmOverlay from '../components/VoteConfirmOverlay';
import { VOTE_COPY } from '../copy';

const CAUSE = { causeId: 'womens_cancer', name: 'Women’s Cancer' };

function renderOverlay(submitting = false) {
  const onBack = jest.fn();
  const onConfirm = jest.fn();
  render(
    <VoteConfirmOverlay
      cause={CAUSE}
      submitting={submitting}
      onBack={onBack}
      onConfirm={onConfirm}
    />,
  );
  return { onBack, onConfirm };
}

describe('VoteConfirmOverlay', () => {
  it('renders nothing without a chosen cause', () => {
    render(
      <VoteConfirmOverlay
        cause={null}
        submitting={false}
        onBack={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );
    expect(screen.queryByTestId('pledge-confirm-overlay')).toBeNull();
  });

  it('frosts the screen behind with the shared BlurSurface', () => {
    renderOverlay();
    const blur = screen.getByTestId('pledge-confirm-blur');
    expect(blur.findAllByType(BlurSurface)).toHaveLength(1);
    expect(blur.findByType('BlurView' as never)).toBeTruthy();
  });

  it('tints the frosted screen with the modal navy', () => {
    renderOverlay();
    const scrim = StyleSheet.flatten(
      screen.getByTestId('pledge-confirm-backdrop').props.style,
    );
    expect(scrim.backgroundColor).toBe(modalColors.navyDeep60);
  });

  it('uses the shared GlassCard surface for the card', () => {
    renderOverlay();
    const slot = screen.getByTestId('pledge-confirm-overlay');
    expect(slot.findAllByType(GlassCard)).toHaveLength(1);
    expect(screen.getByTestId('pledge-confirm-cause').props.children).toBe(
      CAUSE.name,
    );
    expect(screen.getByText(VOTE_COPY.confirmQuestion)).toBeTruthy();
    expect(screen.getByText(VOTE_COPY.oncePerCycle)).toBeTruthy();
  });

  it('keeps the scrim a sibling behind the card (pitfall P10)', () => {
    renderOverlay();
    const scrim = screen.getByTestId('pledge-confirm-backdrop');
    const card = screen.getByTestId('pledge-confirm-overlay');
    expect(scrim.parent).toBe(card.parent);
    const siblings = card.parent?.children ?? [];
    expect(siblings.indexOf(scrim)).toBeLessThan(siblings.indexOf(card));
  });

  it('scrim tap and BACK close it when idle; CONFIRM confirms', () => {
    const { onBack, onConfirm } = renderOverlay();
    fireEvent.press(screen.getByTestId('pledge-confirm-backdrop'));
    fireEvent.press(screen.getByText(VOTE_COPY.back));
    expect(onBack).toHaveBeenCalledTimes(2);
    fireEvent.press(screen.getByText(VOTE_COPY.confirm));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('while submitting, the scrim does nothing and both buttons are disabled', () => {
    const { onBack } = renderOverlay(true);
    fireEvent.press(screen.getByTestId('pledge-confirm-backdrop'));
    expect(onBack).not.toHaveBeenCalled();
    for (const id of ['pledge-confirm-submit', 'pledge-confirm-back']) {
      expect(screen.getByTestId(id).props.accessibilityState).toMatchObject({
        disabled: true,
      });
    }
  });
});
