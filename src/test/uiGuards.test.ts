import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import en from '../i18n/en.json';

/**
 * Mechanically enforces the non-subjective rules in docs/UI_QUALITY_SPEC.md.
 * These are cheap tripwires, not a substitute for the manual review checklist.
 */

const SRC_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const EMOJI = /\p{Emoji_Presentation}/u;

const BANNED_PHRASES = [
  'at the speed of thought',
  'supercharge',
  'unleash',
  'seamless',
  'effortless',
  'empower',
  'revolutionize',
  'game-changing',
  'cutting-edge',
  'next-generation',
  'world-class',
  'best-in-class',
  'blazing fast',
  'lightning fast',
  'harness the power of',
  'reimagine',
  'democratize',
  'level up',
  '10x your',
  'say goodbye to',
  'say hello to',
  'your new favorite',
  'beautifully crafted',
  'delight your users',
];

const BANNED_CLASS_PATTERNS = [
  /(?:^|\s)(?:bg|text|border|ring|from|via|to|shadow|accent)-(?:purple|violet|fuchsia|pink|rose|sky|blue|indigo)-(?:\d{2,3})\b/,
  /bg-clip-text/,
];

const BLOCKING_DIALOGS = /\b(?:alert|confirm|prompt)\s*\(/;

const LITERAL_UI_ATTR = /\b(?:placeholder|aria-label|title)="[^"]*[A-Za-z]{3}/;

function listSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (entry === 'test') continue;
    if (statSync(full).isDirectory()) {
      listSourceFiles(full, acc);
    } else if (/\.(?:ts|tsx)$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

function flattenStrings(node: unknown, prefix = ''): Array<[string, string]> {
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value] as [string, string]]
      : flattenStrings(value, `${prefix}${key}.`),
  );
}

function findBannedPhrase(text: string): string | null {
  const lower = text.toLowerCase();
  return BANNED_PHRASES.find((phrase) => lower.includes(phrase)) ?? null;
}

describe('UI quality guards', () => {
  it('en.json contains no emoji, banned phrases, or sloppy whitespace', () => {
    const violations: string[] = [];
    for (const [key, value] of flattenStrings(en)) {
      if (EMOJI.test(value)) violations.push(`${key}: emoji`);
      const phrase = findBannedPhrase(value);
      if (phrase) violations.push(`${key}: banned phrase "${phrase}"`);
      // Keys ending in Prefix/Suffix are sentence fragments composed around an element and may
      // intentionally carry one boundary space (see editor.legend.emptyPrefix/emptySuffix).
      if (/\s{2,}$/.test(value) || /^\s{2,}/.test(value)) {
        violations.push(`${key}: multiple boundary spaces`);
      }
      if (/ {2,}/.test(value)) violations.push(`${key}: double space`);
    }
    expect(violations, violations.join('\n')).toEqual([]);
  });

  it('source files avoid banned classes, blocking dialogs, emoji, and literal UI copy', () => {
    const violations: string[] = [];
    for (const file of listSourceFiles(SRC_ROOT)) {
      const text = readFileSync(file, 'utf8');
      const lines = text.split(/\r?\n/);
      lines.forEach((line, index) => {
        const where = `${relative(SRC_ROOT, file)}:${index + 1}`;
        for (const pattern of BANNED_CLASS_PATTERNS) {
          if (pattern.test(line)) violations.push(`${where}: banned class ${pattern}`);
        }
        if (BLOCKING_DIALOGS.test(line)) violations.push(`${where}: blocking browser dialog`);
        if (EMOJI.test(line)) violations.push(`${where}: emoji in source`);
        if (LITERAL_UI_ATTR.test(line)) violations.push(`${where}: literal UI text in JSX attribute`);
        const phrase = findBannedPhrase(line);
        if (phrase) violations.push(`${where}: banned phrase "${phrase}"`);
      });
    }
    expect(violations, violations.join('\n')).toEqual([]);
  });
});
