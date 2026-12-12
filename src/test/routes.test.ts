import { describe, expect, it } from 'vitest';
import { parseAppRoute, routeToHash } from '../lib/routes';

describe('app routes', () => {
  it('maps hashes to the gallery or an editor', () => {
    expect(parseAppRoute('')).toBe('maps');
    expect(parseAppRoute('#')).toBe('maps');
    expect(parseAppRoute('#/')).toBe('maps');
    expect(parseAppRoute('#/map/world')).toBe('world-editor');
    expect(parseAppRoute('#/map/world/')).toBe('world-editor');
    expect(parseAppRoute('#/map/us-states')).toBe('us-states-editor');
    expect(parseAppRoute('#/map/us-states/')).toBe('us-states-editor');
    expect(parseAppRoute('#/map/europe')).toBe('europe-editor');
    expect(parseAppRoute('#/map/europe/')).toBe('europe-editor');
    expect(parseAppRoute('#/unknown')).toBe('maps');
  });

  it('builds stable hashes for navigation', () => {
    expect(routeToHash('maps')).toBe('#/');
    expect(routeToHash('world-editor')).toBe('#/map/world');
    expect(routeToHash('us-states-editor')).toBe('#/map/us-states');
    expect(routeToHash('europe-editor')).toBe('#/map/europe');
  });
});
