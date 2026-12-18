import { render, fireEvent, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert, TextInput, type AlertButton } from 'react-native';

import { echoApiService } from '@services/api/echo';
import { pickProfilePhoto } from '@utils/media/pickProfilePhoto';

import AddNewProfileScreen from './AddNewProfileScreen';

jest.mock('@services/tokenManager', () => ({
  tokenManager: { getValidToken: jest.fn().mockResolvedValue('t') },
}));
jest.mock('@services/api/echo', () => ({
  echoApiService: {
    getUploadUrl: jest.fn(),
    uploadMedia: jest.fn(),
    updateRecipientPhoto: jest.fn(),
    updateRecipient: jest.fn(),
    addRecipient: jest.fn(),
    addGuardian: jest.fn(),
  },
}));
jest.mock('@utils/media/pickProfilePhoto', () => ({
  pickProfilePhoto: jest.fn(),
}));
jest.mock('@components/LogoHeader', () => 'LogoHeader');
jest.mock('@components/BackgroundWrapper', () => {
  const react = require('react');
  return ({ children }: { children: React.ReactNode }) =>
    react.createElement('BackgroundWrapper', null, children);
});

const nav = { navigate: jest.fn(), goBack: jest.fn() };
const editRecipient = {
  recipient_id: 'r-1',
  name: 'James',
  email: 'james@email.com',
  profile_image_url: 'https://cdn.example/existing.jpg',
};

describe('AddNewProfileScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('edit mode renders EDIT PROFILE, SAVE, and the Edit Image overlay', () => {
    const { getByText } = render(
      <AddNewProfileScreen
        navigation={nav as never}
        route={{ params: { editRecipient } } as never}
      />,
    );
    expect(getByText('EDIT PROFILE')).toBeTruthy();
    expect(getByText('SAVE')).toBeTruthy();
    expect(getByText('Edit Image +')).toBeTruthy();
  });

  // Figma Dev-Master 7767-5632: the email field is labelled "Email Address".
  it.each([
    ['edit', { editRecipient }],
    ['add', undefined],
  ])('labels the email field "Email Address" in %s mode', (_mode, params) => {
    const { getByText, queryByText } = render(
      <AddNewProfileScreen
        navigation={nav as never}
        route={{ params } as never}
      />,
    );
    expect(getByText('Email Address')).toBeTruthy();
    expect(queryByText('Email')).toBeNull();
  });

  it('create mode still renders ADD PROFILE / ADD / Add Image', () => {
    const { getByText } = render(
      <AddNewProfileScreen
        navigation={nav as never}
        route={{ params: undefined } as never}
      />,
    );
    expect(getByText('ADD PROFILE')).toBeTruthy();
    expect(getByText('ADD')).toBeTruthy();
    expect(getByText('Add Image +')).toBeTruthy();
  });

  describe('edit mode', () => {
    let alertSpy: jest.SpyInstance;
    const mockUpdate = echoApiService.updateRecipient as jest.Mock;

    const renderEdit = () =>
      render(
        <AddNewProfileScreen
          navigation={nav as never}
          route={{ params: { editRecipient } } as never}
        />,
      );
    const inputs = (utils: ReturnType<typeof render>) =>
      utils.UNSAFE_getAllByType(TextInput);
    /** Press the alert button with the given label from the last Alert.alert call. */
    const pressAlertButton = (label: string) => {
      const calls = alertSpy.mock.calls;
      const buttons = (calls[calls.length - 1][2] ?? []) as AlertButton[];
      const btn = buttons.find(b => b.text === label);
      if (!btn) throw new Error(`no alert button ${label}`);
      btn.onPress?.();
    };

    beforeEach(() => {
      alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      mockUpdate.mockResolvedValue({
        success: true,
        data: { recipient_id: 'r-1', name: 'Jamie', email: 'james@email.com' },
      });
    });
    afterEach(() => alertSpy.mockRestore());

    it('prefills name and email and makes both editable', () => {
      const utils = renderEdit();
      const [nameInput, emailInput] = inputs(utils);
      expect(nameInput.props.value).toBe('James');
      expect(emailInput.props.value).toBe('james@email.com');
      expect(nameInput.props.editable).not.toBe(false);
      expect(emailInput.props.editable).not.toBe(false);
    });

    it('does not call the server when nothing changed', async () => {
      const utils = renderEdit();
      fireEvent.press(utils.getByText('SAVE'));
      await waitFor(() => expect(alertSpy).toHaveBeenCalled());
      expect(mockUpdate).not.toHaveBeenCalled();
      expect(echoApiService.getUploadUrl).not.toHaveBeenCalled();
    });

    it('saves a name-only change without uploading anything', async () => {
      const utils = renderEdit();
      fireEvent.changeText(inputs(utils)[0], '  Jamie ');
      fireEvent.press(utils.getByText('SAVE'));

      await waitFor(() =>
        expect(mockUpdate).toHaveBeenCalledWith('r-1', { name: 'Jamie' }),
      );
      expect(echoApiService.getUploadUrl).not.toHaveBeenCalled();
      // Success alert → OK goes back to Manage Recipients (which refetches on focus).
      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith(
          'Success',
          expect.any(String),
          expect.any(Array),
        ),
      );
      pressAlertButton('OK');
      expect(nav.goBack).toHaveBeenCalled();
    });

    it('uploads a newly picked photo and sends only the picture', async () => {
      (pickProfilePhoto as jest.Mock).mockResolvedValue({
        uri: 'file:///new.jpg',
      });
      (echoApiService.getUploadUrl as jest.Mock).mockResolvedValue({
        success: true,
        data: {
          upload_url: 'https://put',
          media_url: 'https://cdn.example/new.jpg',
        },
      });
      (echoApiService.uploadMedia as jest.Mock).mockResolvedValue(undefined);

      const utils = renderEdit();
      fireEvent.press(utils.getByLabelText('Add photo from gallery'));
      await waitFor(() => expect(pickProfilePhoto).toHaveBeenCalled());
      fireEvent.press(utils.getByText('SAVE'));

      await waitFor(() =>
        expect(mockUpdate).toHaveBeenCalledWith('r-1', {
          profile_image_url: 'https://cdn.example/new.jpg',
        }),
      );
      expect(echoApiService.uploadMedia).toHaveBeenCalledWith(
        'https://put',
        'file:///new.jpg',
        'image/jpeg',
      );
      expect(echoApiService.addRecipient).not.toHaveBeenCalled();
    });

    it('asks for confirmation before changing the email', async () => {
      const utils = renderEdit();
      fireEvent.changeText(inputs(utils)[1], 'new@email.com');
      fireEvent.press(utils.getByText('SAVE'));

      expect(alertSpy).toHaveBeenCalledWith(
        'Change email?',
        expect.stringMatching(/future echoes.*new@email\.com/i),
        expect.any(Array),
      );
      expect(mockUpdate).not.toHaveBeenCalled();

      pressAlertButton('Change email');
      await waitFor(() =>
        expect(mockUpdate).toHaveBeenCalledWith('r-1', {
          email: 'new@email.com',
        }),
      );
    });

    it('cancelling the email confirmation saves nothing', async () => {
      const utils = renderEdit();
      fireEvent.changeText(inputs(utils)[1], 'new@email.com');
      fireEvent.press(utils.getByText('SAVE'));
      pressAlertButton('Cancel');
      await new Promise<void>(r => setTimeout(r, 0));
      expect(mockUpdate).not.toHaveBeenCalled();
    });

    it('rejects a malformed email without calling the server', async () => {
      const utils = renderEdit();
      fireEvent.changeText(inputs(utils)[1], 'not-an-email');
      fireEvent.press(utils.getByText('SAVE'));
      expect(alertSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringMatching(/valid email/i),
      );
      expect(mockUpdate).not.toHaveBeenCalled();
    });

    it('rejects a blank name without calling the server', async () => {
      const utils = renderEdit();
      fireEvent.changeText(inputs(utils)[0], '   ');
      fireEvent.press(utils.getByText('SAVE'));
      expect(alertSpy).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringMatching(/name/i),
      );
      expect(mockUpdate).not.toHaveBeenCalled();
    });

    it('shows a clear message when the email belongs to another recipient (409)', async () => {
      mockUpdate.mockResolvedValue({
        success: false,
        statusCode: 409,
        error: 'A recipient with email new@email.com already exists',
      });
      const utils = renderEdit();
      fireEvent.changeText(inputs(utils)[1], 'new@email.com');
      fireEvent.press(utils.getByText('SAVE'));
      pressAlertButton('Change email');

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith(
          'Error',
          'You already have a recipient with this email.',
        ),
      );
      expect(nav.goBack).not.toHaveBeenCalled();
    });
  });
});

// While typing the name, the email field and ADD/SAVE must stay above the
// keyboard: the scroll view keeps that much room under the focused field.
describe('AddNewProfileScreen keyboard clearance', () => {
  it('keeps room under the focused field for the rest of the form', () => {
    const { UNSAFE_getByType } = render(
      <AddNewProfileScreen navigation={nav as never} route={{} as never} />,
    );
    const scroll = UNSAFE_getByType('KeyboardAwareScrollView' as never);
    const { RECIPIENT_FORM_KEYBOARD_CLEARANCE } = jest.requireActual(
      './AddNewProfileScreen',
    );
    const { verticalScale } = jest.requireActual('@theme');
    expect(RECIPIENT_FORM_KEYBOARD_CLEARANCE).toBeGreaterThanOrEqual(
      verticalScale(180),
    );
    expect(scroll.props.bottomOffset).toBe(RECIPIENT_FORM_KEYBOARD_CLEARANCE);
  });
});
