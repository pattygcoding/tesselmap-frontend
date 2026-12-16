import { describe, expect, it } from 'vitest';
import { AuthApiError } from '../features/auth/authApi';
import {
  authErrorToMessageKey,
  authErrorToMessageKeyFromUnknown,
  readAuthErrorCode,
} from '../features/auth/authErrors';

describe('auth error copy mapping', () => {
  it('maps common Firebase Auth codes to actionable en.json keys', () => {
    expect(authErrorToMessageKey('auth/invalid-email')).toBe('auth.errors.invalidEmail');
    expect(authErrorToMessageKey('auth/invalid-credential')).toBe(
      'auth.errors.invalidCredential',
    );
    expect(authErrorToMessageKey('auth/email-already-in-use')).toBe('auth.errors.emailInUse');
    expect(authErrorToMessageKey('auth/popup-blocked')).toBe('auth.errors.popupBlocked');
    expect(authErrorToMessageKey('auth/network-request-failed')).toBe('auth.errors.network');
    // One account per email: a provider collision points back to the email/password sign-in.
    expect(authErrorToMessageKey('auth/account-exists-with-different-credential')).toBe(
      'auth.errors.accountExistsOtherProvider',
    );
  });

  it('maps backend email/password codes to actionable en.json keys', () => {
    expect(authErrorToMessageKey('EMAIL_IN_USE')).toBe('auth.errors.emailInUse');
    expect(authErrorToMessageKey('PASSWORD_BREACHED')).toBe('auth.errors.passwordBreached');
    expect(authErrorToMessageKey('ACCOUNT_LOCKED')).toBe('auth.errors.accountLocked');
    expect(authErrorToMessageKey('EMAIL_VERIFICATION_REQUIRED')).toBe(
      'auth.errors.emailVerificationRequired',
    );
    expect(authErrorToMessageKey('DISPOSABLE_EMAIL')).toBe('auth.errors.disposableEmail');
    expect(authErrorToMessageKey('CURRENT_PASSWORD_INCORRECT')).toBe(
      'auth.errors.currentPasswordIncorrect',
    );
    expect(authErrorToMessageKey('USERNAME_CONFIRMATION_FAILED')).toBe(
      'auth.errors.deleteAccountConfirmMismatch',
    );
    expect(authErrorToMessageKey('REGISTRATION_RATE_LIMIT_EXCEEDED')).toBe(
      'auth.errors.tooManyRequests',
    );
  });

  it('falls back to the generic key for unknown or missing codes', () => {
    expect(authErrorToMessageKey('auth/new-provider-code')).toBe('auth.errors.generic');
    expect(authErrorToMessageKey(null)).toBe('auth.errors.generic');
    expect(authErrorToMessageKey(undefined)).toBe('auth.errors.generic');
  });

  it('reads a code from a FirebaseError-shaped object without showing its message', () => {
    expect(readAuthErrorCode({ code: 'auth/weak-password', message: 'vendor text' })).toBe(
      'auth/weak-password',
    );
    expect(readAuthErrorCode({ code: 42 })).toBeNull();
    expect(readAuthErrorCode(new Error('no code'))).toBeNull();
    expect(readAuthErrorCode(null)).toBeNull();
  });

  it('prefers the AuthApiError code when resolving an unknown error', () => {
    expect(authErrorToMessageKeyFromUnknown(new AuthApiError('INVALID_CREDENTIAL'))).toBe(
      'auth.errors.invalidCredential',
    );
    expect(authErrorToMessageKeyFromUnknown({ code: 'auth/popup-blocked' })).toBe(
      'auth.errors.popupBlocked',
    );
    expect(authErrorToMessageKeyFromUnknown(new Error('boom'))).toBe('auth.errors.generic');
  });
});

