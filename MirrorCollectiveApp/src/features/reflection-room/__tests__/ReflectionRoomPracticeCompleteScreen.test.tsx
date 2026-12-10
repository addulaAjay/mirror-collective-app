/**
 * Practice Complete (handoff V1.1 §9, §14 "Practice completion language"):
 * shown only after the server accepted the completion. It confirms a recorded
 * action and offers Back to Reflection Room and Back Home; it never claims a
 * pattern improved.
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

  it('confirms the saved practice with the V1.1 copy', () => {
    const { getByText, queryByText } = render(
      <ReflectionRoomPracticeCompleteScreen />,
    );
    expect(getByText('PRACTICE COMPLETE')).toBeTruthy();
    expect(getByText('Practice saved. One small step taken.')).toBeTruthy();
    expect(queryByText(/shifted|improv|Updated Echo Map/i)).toBeNull();
  });

  it('Back to Reflection Room opens the room', () => {
    const { getByLabelText } = render(<ReflectionRoomPracticeCompleteScreen />);
    fireEvent.press(getByLabelText('Back to Reflection Room'));
    expect(mockNavigate).toHaveBeenCalledWith('ReflectionRoomCore');
  });

  it('Back Home opens Home without touching Reflection Room data', () => {
    const { getByLabelText } = render(<ReflectionRoomPracticeCompleteScreen />);
    fireEvent.press(getByLabelText('Back Home'));
    expect(mockNavigate).toHaveBeenCalledWith('TalkToMirror');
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
