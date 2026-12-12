import en from './en.json';

type Join<K extends string, P extends string> = `${K}.${P}`;

/** Recursively derives the dotted key union from the locale JSON. */
type Paths<T> = T extends string
  ? never
  : {
      [K in keyof T & string]: T[K] extends string ? K : Join<K, Paths<T[K]>>;
    }[keyof T & string];

export type MessageKey = Paths<typeof en>;

function resolvePath(key: string): string | undefined {
  let current: unknown = en;
  for (const part of key.split('.')) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Looks up a UI string from `en.json` and interpolates `{placeholders}`.
 * Unknown keys fall back to the key itself so missing copy is obvious in the UI.
 */
export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const template = resolvePath(key);
  if (template === undefined) {
    if (import.meta.env.DEV) console.warn(`Missing i18n key: ${key}`);
    return key;
  }
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    params[name] === undefined ? match : String(params[name]),
  );
}

/** Raw locale tree, for cases that need structured access (e.g. preset lists). */
export const messages = en;
