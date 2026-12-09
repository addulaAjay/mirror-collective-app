import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import LandingInfoOverlay from '../components/LandingInfoOverlay';
import { LANDING_INFO_PAGES } from '../copy/strings';

describe('LandingInfoOverlay', () => {
  it('renders nothing visible while closed', () => {
    render(<LandingInfoOverlay visible={false} onClose={jest.fn()} />);
    expect(screen.queryByText('A quick check-in with yourself.')).toBeNull();
  });

  it('shows page 1 with its subtitle, and the forward arrow only', () => {
    render(<LandingInfoOverlay visible onClose={jest.fn()} />);
    expect(screen.getByText(LANDING_INFO_PAGES[0].title)).toBeTruthy();
    expect(screen.getByText('A quick check-in with yourself.')).toBeTruthy();
    expect(screen.getByText('Change starts here.')).toBeTruthy();
    expect(screen.getByLabelText('Next')).toBeTruthy();
    expect(screen.queryByLabelText('Previous')).toBeNull();
  });

  it('pages forward to page 2 and back', () => {
    render(<LandingInfoOverlay visible onClose={jest.fn()} />);
    fireEvent.press(screen.getByLabelText('Next'));
    expect(screen.getByText(LANDING_INFO_PAGES[1].title)).toBeTruthy();
    expect(screen.getByText(LANDING_INFO_PAGES[1].note as string)).toBeTruthy();
    expect(screen.queryByLabelText('Next')).toBeNull();
    fireEvent.press(screen.getByLabelText('Previous'));
    expect(screen.getByText(LANDING_INFO_PAGES[0].title)).toBeTruthy();
  });

  it('closes from the × button', () => {
    const onClose = jest.fn();
    render(<LandingInfoOverlay visible onClose={onClose} />);
    fireEvent.press(screen.getByLabelText('Close info'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('reopens on page 1', () => {
    const { rerender } = render(
      <LandingInfoOverlay visible onClose={jest.fn()} />,
    );
    fireEvent.press(screen.getByLabelText('Next'));
    rerender(<LandingInfoOverlay visible={false} onClose={jest.fn()} />);
    rerender(<LandingInfoOverlay visible onClose={jest.fn()} />);
    expect(screen.getByText('A quick check-in with yourself.')).toBeTruthy();
  });
});
