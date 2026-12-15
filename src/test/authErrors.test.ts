import { describe, expect, it } from 'vitest';
import { authErrorToMessageKey, readAuthErrorCode } from '../features/auth/authErrors';

describe('auth error copy mapping', () => {
  it('maps common Firebase Auth codes to actionable en.json keys', () => {
    expect(authErrorToMessageKey('auth/invalid-email')).toBe('auth.errors.invalidEmail');
    expect(authErrorToMessageKey('auth/invalid-credential')).toBe(
      'auth.errors.invalidCredential',
    );
    expect(authErrorToMessageKey('auth/email-already-in-use')).toBe('auth.errors.emailInUse');
    expect(authErrorToMessageKey('auth/popup-blocked')).toBe('auth.errors.popupBlocked');
    expect(authErrorToMessageKey('auth/network-request-failed')).toBe('auth.errors.network');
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
});
