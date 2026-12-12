import { describe, expect, it } from 'vitest';
import en from '../i18n/en.json';
import { t } from '../i18n';

function flattenKeys(node: unknown, prefix = ''): string[] {
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : flattenKeys(value, `${prefix}${key}.`),
  );
}

describe('i18n locale file', () => {
  it('resolves every key in en.json to a non-empty string', () => {
    const keys = flattenKeys(en);
    expect(keys.length).toBeGreaterThan(100);
    for (const key of keys) {
      const value = t(key as never);
      expect(value.length, key).toBeGreaterThan(0);
      expect(value, key).not.toBe(key);
    }
  });

  it('interpolates placeholders and leaves missing parameters visible', () => {
    expect(t('ai.form.generating', { completed: 3, total: 197 })).toBe('Populating 3/197…');
    expect(t('editor.legend.countHint', { count: 4 })).toBe('4 regions colored');
    expect(t('editor.legend.countHint')).toBe('{count} regions colored');
  });

  it('falls back to the key name for unknown entries', () => {
    expect(t('missing.key' as never)).toBe('missing.key');
  });
});
