// @visual-qa none: unit test
/**
 * Mirror Moment loading (Dev-Master 7128:9225 + animation 7128:9561) shows the
 * same four-arch tuning icons as the quiz Loading screen, not a spinner.
 */
import { act, render, screen } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, ActivityIndicator } from 'react-native';

import { MomentLoadingBlock } from '@features/reflection-room/components/MomentStateBlock';
import { __setPrefsClientForTests } from '@features/reflection-room/v11';
import { MockPrefsClient } from '@features/reflection-room/v11/preferences';

beforeEach(() => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockImplementation(() => Promise.resolve(true));
  __setPrefsClientForTests(new MockPrefsClient());
});

afterEach(() => {
  __setPrefsClientForTests(null);
  jest.restoreAllMocks();
});

it('shows the four tuning icons instead of a spinner', async () => {
  render(<MomentLoadingBlock />);
  await act(async () => {});
  expect(
    screen.getAllByTestId('rr-loading-icon', { includeHiddenElements: true }),
  ).toHaveLength(4);
  expect(screen.UNSAFE_queryByType(ActivityIndicator)).toBeNull();
  expect(screen.getByText('Please wait.')).toBeTruthy();
});
