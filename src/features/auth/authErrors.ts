import type { MessageKey } from '../../i18n';
import { AuthApiError } from './authApi';

/**
 * Maps Firebase Auth codes and backend API codes to en.json keys. Raw SDK/API messages are
 * never shown: they can name a vendor or leave the user without a next step.
 */
const AUTH_ERROR_KEYS: ReadonlyMap<string, MessageKey> = new Map<string, MessageKey>([
  // Firebase Auth web SDK codes (Google popup, token refresh, fallbacks).
  ['auth/invalid-email', 'auth.errors.invalidEmail'],
  ['auth/missing-password', 'auth.errors.missingPassword'],
  ['auth/invalid-credential', 'auth.errors.invalidCredential'],
  ['auth/wrong-password', 'auth.errors.wrongPassword'],
  ['auth/user-not-found', 'auth.errors.userNotFound'],
  ['auth/user-disabled', 'auth.errors.userDisabled'],
  ['auth/email-already-in-use', 'auth.errors.emailInUse'],
  // One account per email: a Google popup cannot create a second account on an email that
  // already belongs to an email/password account (and vice versa).
  ['auth/account-exists-with-different-credential', 'auth.errors.accountExistsOtherProvider'],
  ['auth/credential-already-in-use', 'auth.errors.accountExistsOtherProvider'],
  ['auth/weak-password', 'auth.errors.weakPassword'],
  ['auth/too-many-requests', 'auth.errors.tooManyRequests'],
  ['auth/network-request-failed', 'auth.errors.network'],
  ['auth/popup-closed-by-user', 'auth.errors.popupClosed'],
  ['auth/popup-blocked', 'auth.errors.popupBlocked'],
  ['auth/cancelled-popup-request', 'auth.errors.popupCancelled'],
  ['auth/operation-not-allowed', 'auth.errors.operationNotAllowed'],
  ['auth/unauthorized-domain', 'auth.errors.unauthorizedDomain'],
  ['auth/requires-recent-login', 'auth.errors.requiresRecentLogin'],
  // Backend /api/auth codes (email + password accounts; the email is the username).
  ['REGISTRATION_FIELDS_REQUIRED', 'auth.errors.registrationFieldsRequired'],
  ['INVALID_EMAIL', 'auth.errors.invalidEmail'],
  ['DISPOSABLE_EMAIL', 'auth.errors.disposableEmail'],
  ['WEAK_PASSWORD', 'auth.errors.weakPassword'],
  ['PASSWORD_BREACHED', 'auth.errors.passwordBreached'],
  ['PASSWORD_SECURITY_UNAVAILABLE', 'auth.errors.passwordSecurityUnavailable'],
  ['INVALID_PHONE', 'auth.errors.invalidPhone'],
  ['TERMS_REQUIRED', 'auth.errors.acceptTermsRequired'],
  ['AGE_REQUIRED', 'auth.errors.ageConfirmationRequired'],
  ['EMAIL_IN_USE', 'auth.errors.emailInUse'],
  ['LOGIN_FIELDS_REQUIRED', 'auth.errors.loginFieldsRequired'],
  ['INVALID_CREDENTIAL', 'auth.errors.invalidCredential'],
  ['ACCOUNT_LOCKED', 'auth.errors.accountLocked'],
  ['EMAIL_VERIFICATION_REQUIRED', 'auth.errors.emailVerificationRequired'],
  ['USER_DISABLED', 'auth.errors.userDisabled'],
  ['TOO_MANY_REQUESTS', 'auth.errors.tooManyRequests'],
  ['AUTH_RATE_LIMIT_EXCEEDED', 'auth.errors.tooManyRequests'],
  ['REGISTRATION_RATE_LIMIT_EXCEEDED', 'auth.errors.tooManyRequests'],
  ['CURRENT_PASSWORD_REQUIRED', 'auth.errors.currentPasswordRequired'],
  ['NEW_PASSWORD_REQUIRED', 'auth.errors.newPasswordRequired'],
  ['CURRENT_PASSWORD_INCORRECT', 'auth.errors.currentPasswordIncorrect'],
  ['USERNAME_CONFIRMATION_REQUIRED', 'auth.errors.deleteAccountConfirmMismatch'],
  ['USERNAME_CONFIRMATION_FAILED', 'auth.errors.deleteAccountConfirmMismatch'],
  ['AUTH_NOT_CONFIGURED', 'auth.errors.notConfigured'],
  ['PRICING_UNAVAILABLE', 'auth.errors.pricingUnavailable'],
  ['NETWORK', 'auth.errors.network'],
]);

export function authErrorToMessageKey(code: string | null | undefined): MessageKey {
  if (!code) return 'auth.errors.generic';
  return AUTH_ERROR_KEYS.get(code) ?? 'auth.errors.generic';
}

export function readAuthErrorCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : null;
}

/** Resolves either an {@link AuthApiError} or a FirebaseError-shaped object to an en.json key. */
export function authErrorToMessageKeyFromUnknown(error: unknown): MessageKey {
  if (error instanceof AuthApiError) return authErrorToMessageKey(error.code);
  return authErrorToMessageKey(readAuthErrorCode(error));
}

