import { describe, expect, it } from 'vitest';
import {
  EMAIL_PATTERN,
  PASSWORD_MIN_LENGTH,
  isValidEmail,
  isValidPassword,
  isValidPhoneNumber,
  isValidUsername,
  normalizePhoneDigits,
} from '../features/auth/authValidation';

describe('auth validation', () => {
  it('validates email addresses', () => {
    expect(EMAIL_PATTERN.test('user@example.com')).toBe(true);
    expect(isValidEmail('  user@example.co.uk ')).toBe(true);
    expect(isValidEmail('user@example')).toBe(false);
    expect(isValidEmail('user @example.com')).toBe(false);
  });

  it('requires 8+ characters with upper, lower, number, and symbol', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8);
    expect(isValidPassword('Str0ng!Pass')).toBe(true);
    expect(isValidPassword('Str0ng!')).toBe(false);
    expect(isValidPassword('str0ng!pass')).toBe(false);
    expect(isValidPassword('STR0NG!PASS')).toBe(false);
    expect(isValidPassword('Str0ngPass')).toBe(false);
    expect(isValidPassword('Aa1!' + 'x'.repeat(200))).toBe(false);
  });

  it('treats phone as optional but requires 10 digits when present', () => {
    expect(isValidPhoneNumber('')).toBe(true);
    expect(isValidPhoneNumber('(940) 565-2324')).toBe(true);
    expect(isValidPhoneNumber('+1 940 565 2324')).toBe(true);
    expect(isValidPhoneNumber('940-565')).toBe(false);
    expect(normalizePhoneDigits('1-940-565-2324')).toBe('9405652324');
  });

  it('validates usernames with letters, numbers, dots, underscores, and hyphens', () => {
    expect(isValidUsername('patty')).toBe(true);
    expect(isValidUsername('patty.g_7-x')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('has space')).toBe(false);
    expect(isValidUsername('-leading-dash')).toBe(false);
  });
});
