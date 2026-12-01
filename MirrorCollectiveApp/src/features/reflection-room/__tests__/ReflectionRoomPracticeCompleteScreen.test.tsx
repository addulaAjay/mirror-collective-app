/**
 * Smoke tests for the Practice Complete screen.
 *  - Renders §12.10 complete header + body verbatim.
 *  - Three CTAs render and route correctly.
 */

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';

// The global react-native-svg mock omits SvgXml; register it here (matches the
// pattern used by the Mirror Moment + Echo Signature card tests) so the
// decorative echo-signature waveform renders as a stub instead of undefined.
(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn(), replace: jest.fn() }),
    useRoute: () => ({ params: {} }),
    useFocusEffect: jest.fn(),
  };
});

jest.mock('@components/BackgroundWrapper', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: ({ children }: any) => <View>{children}</View> };
});

jest.mock('@components/LogoHeader', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: () => <View testID="logo-header" /> };
});

import ReflectionRoomPracticeCompleteScreen from '@screens/reflectionRoom/ReflectionRoomPracticeCompleteScreen';

describe('ReflectionRoomPracticeCompleteScreen', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
  });

  it('renders the §12.10 complete header verbatim', () => {
    const { getByText } = render(<ReflectionRoomPracticeCompleteScreen />);
    expect(getByText('PRACTICE COMPLETE')).toBeTruthy();
  });

  it('renders the §12.10 complete body verbatim', () => {
    const { getByText } = render(<ReflectionRoomPracticeCompleteScreen />);
    expect(
      getByText(
        'Nice. You noticed it. You shifted it. The more you notice, the easier it gets to choose differently.',
      ),
    ).toBeTruthy();
  });

  it('renders the single Figma post-complete CTA (7128:8490)', () => {
    const { getByText, queryByText } = render(
      <ReflectionRoomPracticeCompleteScreen />,
    );
    expect(getByText('Go to Reflection Room')).toBeTruthy();
    expect(queryByText('Back Home')).toBeNull();
    expect(queryByText('View Updated Echo Map')).toBeNull();
  });

  it('Go to Reflection Room navigates to the core Reflection Room', () => {
    const { getByLabelText } = render(<ReflectionRoomPracticeCompleteScreen />);
    fireEvent.press(getByLabelText('Go to Reflection Room'));
    expect(mockNavigate).toHaveBeenCalledWith('ReflectionRoomCore');
  });
});
