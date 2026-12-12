import { beforeEach, describe, expect, it } from 'vitest';
import { hexToHsv, hsvToHex } from '../features/editor/color/colorUtils';
import {
  MAX_RECENT_COLORS,
  RECENT_COLORS_STORAGE_KEY,
  useRecentColorsStore,
} from '../features/editor/color/recentColors';

describe('gradient color math', () => {
  it('round-trips palette and primary colors through HSV', () => {
    const samples = [
      '#2563EB',
      '#DC2626',
      '#16A34A',
      '#D97706',
      '#7C3AED',
      '#0891B2',
      '#DB2777',
      '#4F46E5',
      '#0D9488',
      '#EA580C',
      '#65A30D',
      '#64748B',
      '#000000',
      '#FFFFFF',
      '#808080',
      '#FF8000',
    ];
    for (const hex of samples) {
      expect(hsvToHex(hexToHsv(hex)), hex).toBe(hex);
    }
  });

  it('maps HSV primaries to their hex values', () => {
    expect(hsvToHex({ h: 0, s: 1, v: 1 })).toBe('#FF0000');
    expect(hsvToHex({ h: 120, s: 1, v: 1 })).toBe('#00FF00');
    expect(hsvToHex({ h: 240, s: 1, v: 1 })).toBe('#0000FF');
    expect(hsvToHex({ h: 0, s: 0, v: 1 })).toBe('#FFFFFF');
    expect(hsvToHex({ h: 210, s: 0, v: 0 })).toBe('#000000');
  });

  it('normalizes three-digit hex input', () => {
    expect(hexToHsv('#f0a')).toEqual(hexToHsv('#FF00AA'));
  });
});

describe('recent color history', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useRecentColorsStore.getState().clear();
  });

  it('keeps newest first, deduplicates case-insensitively, and persists to localStorage', () => {
    const { remember } = useRecentColorsStore.getState();
    remember('#2563EB');
    remember('#DC2626');
    remember('#2563eb');

    expect(useRecentColorsStore.getState().colors).toEqual(['#2563EB', '#DC2626']);
    expect(JSON.parse(window.localStorage.getItem(RECENT_COLORS_STORAGE_KEY) ?? '[]')).toEqual([
      '#2563EB',
      '#DC2626',
    ]);
  });

  it('ignores invalid values and caps the stored history', () => {
    const { remember } = useRecentColorsStore.getState();
    remember('not-a-color');
    remember('#12');
    expect(useRecentColorsStore.getState().colors).toHaveLength(0);

    for (let i = 0; i < MAX_RECENT_COLORS + 4; i++) {
      remember(`#${(0x200000 + i).toString(16).slice(-6).toUpperCase()}`);
    }
    expect(useRecentColorsStore.getState().colors).toHaveLength(MAX_RECENT_COLORS);
  });
});
