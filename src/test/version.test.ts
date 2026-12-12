import { describe, expect, it } from 'vitest';
import { APP_VERSION } from '../lib/version';
import { t } from '../i18n';

describe('app version footer', () => {
  it('follows the v<YY>.<MMDD>.<build> release format', () => {
    const match = /^v(\d{2})\.(\d{2})(\d{2})\.(\d{1,3})$/.exec(APP_VERSION);
    expect(match, APP_VERSION).not.toBeNull();
    const [, , month, day] = match ?? [];
    expect(Number(month)).toBeGreaterThanOrEqual(1);
    expect(Number(month)).toBeLessThanOrEqual(12);
    expect(Number(day)).toBeGreaterThanOrEqual(1);
    expect(Number(day)).toBeLessThanOrEqual(31);
  });

  it('renders with the alpha channel label', () => {
    expect(t('app.versionLabel', { version: APP_VERSION })).toBe(`alpha ${APP_VERSION}`);
  });
});
