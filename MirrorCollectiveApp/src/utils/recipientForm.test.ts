import {
  buildRecipientUpdate,
  isValidEmail,
  recipientSaveErrorMessage,
  validateRecipientFields,
} from './recipientForm';

const original = { name: 'James', email: 'james@email.com' };

describe('isValidEmail', () => {
  it.each(['a@b.co', 'first.last+tag@sub.example.org'])('accepts %s', e =>
    expect(isValidEmail(e)).toBe(true),
  );
  it.each(['', 'james', 'james@', '@b.co', 'a b@c.co', 'a@b'])(
    'rejects %p',
    e => expect(isValidEmail(e)).toBe(false),
  );
});

describe('validateRecipientFields', () => {
  it('requires a name and an email after trimming', () => {
    expect(validateRecipientFields('   ', 'a@b.co')).toMatch(/name/i);
    expect(validateRecipientFields('Jo', '  ')).toMatch(/email/i);
  });
  it('rejects a malformed email', () => {
    expect(validateRecipientFields('Jo', 'not-an-email')).toMatch(
      /valid email/i,
    );
  });
  it('rejects a name over 100 characters', () => {
    expect(validateRecipientFields('x'.repeat(101), 'a@b.co')).toMatch(/100/);
  });
  it('accepts valid input (surrounding spaces ignored)', () => {
    expect(validateRecipientFields('  Jo  ', ' a@b.co ')).toBeNull();
  });
});

describe('buildRecipientUpdate', () => {
  it('returns an empty object when nothing changed', () => {
    expect(
      buildRecipientUpdate(original, {
        name: ' James ',
        email: 'JAMES@email.com ',
      }),
    ).toEqual({});
  });
  it('includes only the trimmed name when only the name changed', () => {
    expect(
      buildRecipientUpdate(original, {
        name: ' Jamie ',
        email: 'james@email.com',
      }),
    ).toEqual({
      name: 'Jamie',
    });
  });
  it('includes only the trimmed email when only the email changed', () => {
    expect(
      buildRecipientUpdate(original, {
        name: 'James',
        email: ' new@email.com ',
      }),
    ).toEqual({
      email: 'new@email.com',
    });
  });
  it('includes the picture when one was uploaded', () => {
    expect(
      buildRecipientUpdate(original, {
        name: 'James',
        email: 'james@email.com',
        profileImageUrl: 'https://s3/profiles/u/x.jpg',
      }),
    ).toEqual({ profile_image_url: 'https://s3/profiles/u/x.jpg' });
  });
});

describe('recipientSaveErrorMessage', () => {
  it('maps 409 to a duplicate-recipient message', () => {
    expect(
      recipientSaveErrorMessage({
        success: false,
        statusCode: 409,
        error: 'A recipient with email x@y.co already exists',
      }),
    ).toBe('You already have a recipient with this email.');
  });
  it('uses the field-level validation message for 422', () => {
    expect(
      recipientSaveErrorMessage({
        success: false,
        statusCode: 422,
        error: 'Validation Error',
        message: 'email: value is not a valid email address',
      }),
    ).toBe('email: value is not a valid email address');
  });
  it('maps 404 to a not-found message', () => {
    expect(
      recipientSaveErrorMessage({
        success: false,
        statusCode: 404,
        error: 'Recipient not found',
      }),
    ).toMatch(/no longer exists/i);
  });
  it('falls back to the server message, then a generic one', () => {
    expect(recipientSaveErrorMessage({ success: false, message: 'Boom' })).toBe(
      'Boom',
    );
    expect(recipientSaveErrorMessage({ success: false })).toBe(
      'Failed to update recipient',
    );
  });
});
