import { describe, expect, it } from 'vitest';
import { AppErrorBoundary } from '../components/AppErrorBoundary';
import { normalizeError } from '../lib/errors';

describe('normalizeError', () => {
  it('keeps Error instances as-is', () => {
    const error = new Error('boom');
    expect(normalizeError(error)).toBe(error);
  });

  it('wraps thrown strings', () => {
    const error = normalizeError('render failed');
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('render failed');
  });

  it('serializes thrown objects', () => {
    expect(normalizeError({ code: 42 }).message).toBe('{"code":42}');
  });

  it('falls back for empty or unserializable values', () => {
    expect(normalizeError(undefined).message).toBe('undefined');
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(normalizeError(circular).message).toBe('[object Object]');
  });
});

describe('AppErrorBoundary', () => {
  it('stores a normalized error for the fallback page', () => {
    const state = AppErrorBoundary.getDerivedStateFromError(new Error('exploded'));
    expect(state.error).toBeInstanceOf(Error);
    expect(state.error?.message).toBe('exploded');
  });

  it('normalizes non-Error throws', () => {
    expect(AppErrorBoundary.getDerivedStateFromError('exploded').error?.message).toBe('exploded');
  });
});
