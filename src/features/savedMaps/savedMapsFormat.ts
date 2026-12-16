/** Locale-aware "saved on" label; the ISO value still lives in the <time> element. */
export function formatSavedMapDate(
  value: string | number,
  locale?: string,
  timeZone?: string,
): string {
  const timestamp = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(timestamp)) return '';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(timestamp);
}
