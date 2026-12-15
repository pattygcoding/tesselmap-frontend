import { create } from 'zustand';

export const RECENT_COLORS_STORAGE_KEY = 'tesselmapper:recent-colors:v1';
export const MAX_RECENT_COLORS = 10;

const HEX_PATTERN = /^#[0-9A-F]{6}$/;

function readStoredColors(): string[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(RECENT_COLORS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((value): value is string => typeof value === 'string')
      .map((value) => value.trim().toUpperCase())
      .filter((value) => HEX_PATTERN.test(value))
      .slice(0, MAX_RECENT_COLORS);
  } catch {
    return [];
  }
}

function writeStoredColors(colors: readonly string[]): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(RECENT_COLORS_STORAGE_KEY, JSON.stringify(colors));
    }
  } catch {
    // Ignore storage quota / private-mode failures; recents are a convenience.
  }
}

interface RecentColorsState {
  colors: string[];
  remember: (hex: string) => void;
  clear: () => void;
}

/**
 * Most-recently-used custom colors, persisted to localStorage so the palette survives reloads.
 * Deduplicated, newest first, capped at MAX_RECENT_COLORS.
 */
export const useRecentColorsStore = create<RecentColorsState>((set, get) => ({
  colors: readStoredColors(),
  remember: (hex) => {
    const color = hex.trim().toUpperCase();
    if (!HEX_PATTERN.test(color)) return;
    const next = [color, ...get().colors.filter((c) => c !== color)].slice(0, MAX_RECENT_COLORS);
    writeStoredColors(next);
    set({ colors: next });
  },
  clear: () => {
    writeStoredColors([]);
    set({ colors: [] });
  },
}));
