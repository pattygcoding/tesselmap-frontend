/**
 * Client-side mirrors of the backend registration rules (Takeoff Engine parity): email shape,
 * 8+ character mixed password, optional 10-digit US phone, and the username format.
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;

const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function isValidPassword(value: string): boolean {
  if (value.length < PASSWORD_MIN_LENGTH || value.length > PASSWORD_MAX_LENGTH) return false;
  return /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
}

export function isValidUsername(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < USERNAME_MIN_LENGTH || trimmed.length > USERNAME_MAX_LENGTH) return false;
  return USERNAME_PATTERN.test(trimmed);
}

/** Strips formatting and an optional US country code, returning digits only. */
export function normalizePhoneDigits(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1);
  return digits;
}

/** A phone number is valid if empty (field is optional) or resolves to exactly 10 digits. */
export function isValidPhoneNumber(value: string): boolean {
  if (!value.trim()) return true;
  return normalizePhoneDigits(value).length === 10;
}
