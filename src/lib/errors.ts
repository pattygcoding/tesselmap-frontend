/**
 * Normalizes anything thrown by React (Error, string, DOMException, undefined)
 * into an Error so the crash page always has real text to show.
 */
export function normalizeError(value: unknown): Error {
  if (value instanceof Error) return value;
  if (typeof value === 'string' && value.trim().length > 0) return new Error(value);
  try {
    const serialized = JSON.stringify(value);
    if (serialized && serialized !== '{}') return new Error(serialized);
  } catch {
    // Fall through to the generic message for circular or unserializable values.
  }
  return new Error(String(value));
}
