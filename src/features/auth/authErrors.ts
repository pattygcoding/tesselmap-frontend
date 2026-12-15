import type { MessageKey } from '../../i18n';

/**
 * Maps Firebase Auth error codes to en.json keys. Raw SDK messages are never shown: they can
 * name the vendor and leave the user without a next step.
 */
const AUTH_ERROR_KEYS: ReadonlyMap<string, MessageKey> = new Map<string, MessageKey>([
  ['auth/invalid-email', 'auth.errors.invalidEmail'],
  ['auth/missing-password', 'auth.errors.missingPassword'],
  ['auth/invalid-credential', 'auth.errors.invalidCredential'],
  ['auth/wrong-password', 'auth.errors.wrongPassword'],
  ['auth/user-not-found', 'auth.errors.userNotFound'],
  ['auth/user-disabled', 'auth.errors.userDisabled'],
  ['auth/email-already-in-use', 'auth.errors.emailInUse'],
  ['auth/weak-password', 'auth.errors.weakPassword'],
  ['auth/too-many-requests', 'auth.errors.tooManyRequests'],
  ['auth/network-request-failed', 'auth.errors.network'],
  ['auth/popup-closed-by-user', 'auth.errors.popupClosed'],
  ['auth/popup-blocked', 'auth.errors.popupBlocked'],
  ['auth/cancelled-popup-request', 'auth.errors.popupCancelled'],
  ['auth/operation-not-allowed', 'auth.errors.operationNotAllowed'],
  ['auth/unauthorized-domain', 'auth.errors.unauthorizedDomain'],
  ['auth/requires-recent-login', 'auth.errors.requiresRecentLogin'],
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
