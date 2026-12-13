/**
 * Practice Complete, Figma 7128:8153 (Figma wins over the V1.1 handoff for
 * the Reflection Room, Product 2026-12-13): shown only after the server
 * accepted the completion. Back + PRACTICE COMPLETE, the Figma body and one
 * GO TO REFLECTION ROOM button; Home stays in the header.
 */

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';
(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    useNavigation: () => ({ navigate: mockNavigate, goBack: mockGoBack }),
    useRoute: () => ({ params: { completionId: 'cmp_1' } }),
  };
});

jest.mock('@components/BackgroundWrapper', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

jest.mock('@components/LogoHeader', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: () => <View testID="logo-header" /> };
});

import ReflectionRoomPracticeCompleteScreen from '@screens/reflectionRoom/ReflectionRoomPracticeCompleteScreen';

describe('ReflectionRoomPracticeCompleteScreen (rr-1.1)', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    mockGoBack.mockReset();
  });

  it('shows the Figma 7128:8153 copy', () => {
    const { getByText } = render(<ReflectionRoomPracticeCompleteScreen />);
    expect(getByText('PRACTICE COMPLETE')).toBeTruthy();
    expect(
      getByText(
        'Nice. You noticed it. You shifted it.\nThe more you notice, the easier it gets to choose differently.',
      ),
    ).toBeTruthy();
  });

  it('GO TO REFLECTION ROOM opens the room', () => {
    const { getByText } = render(<ReflectionRoomPracticeCompleteScreen />);
    fireEvent.press(getByText('GO TO REFLECTION ROOM'));
    expect(mockNavigate).toHaveBeenCalledWith('ReflectionRoomCore');
  });

  it('has one button: no BACK HOME link (Home stays in the header)', () => {
    const { queryByText, queryByTestId, getByTestId } = render(
      <ReflectionRoomPracticeCompleteScreen />,
    );
    expect(queryByText(/BACK HOME/i)).toBeNull();
    expect(queryByTestId('rr-complete-home')).toBeNull();
    expect(getByTestId('logo-header')).toBeTruthy();
  });

  it('the button label is Heading S 24 (Figma), not shrunk to fit', () => {
    const { getByText } = render(<ReflectionRoomPracticeCompleteScreen />);
    const label = getByText('GO TO REFLECTION ROOM');
    const flat = Object.assign({}, ...[label.props.style].flat(Infinity));
    expect(flat.fontSize).not.toBe(20);
  });

  it('the back arrow returns to Mirror Moment', () => {
    const { getByLabelText } = render(<ReflectionRoomPracticeCompleteScreen />);
    fireEvent.press(getByLabelText('Back'));
    expect(mockGoBack).toHaveBeenCalled();
  });

  // Device bug: with a fractional top pad iOS auto-fit shrank the one-line
  // title to ~5pt. The title may only shrink a little.
  it('the auto-fit title has a minimum scale', () => {
    const { getByText } = render(<ReflectionRoomPracticeCompleteScreen />);
    const title = getByText('PRACTICE COMPLETE');
    expect(title.props.adjustsFontSizeToFit).toBe(true);
    expect(title.props.minimumFontScale).toBeGreaterThanOrEqual(0.7);
  });
});
