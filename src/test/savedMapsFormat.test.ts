import { describe, expect, it } from 'vitest';
import { formatSavedMapDate } from '../features/savedMaps/savedMapsFormat';

describe('saved map formatting', () => {
  it('formats ISO timestamps for the requested locale and time zone', () => {
    const label = formatSavedMapDate('2026-01-15T12:30:00.000Z', 'en-US', 'UTC');
    expect(label).toContain('Jan 15, 2026');
    expect(label).toContain('12:30');
  });

  it('accepts epoch milliseconds and returns an empty string for invalid input', () => {
    expect(formatSavedMapDate(Date.UTC(2026, 0, 15, 12, 30), 'en-US', 'UTC')).toContain(
      'Jan 15, 2026',
    );
    expect(formatSavedMapDate('not a date')).toBe('');
  });
});
