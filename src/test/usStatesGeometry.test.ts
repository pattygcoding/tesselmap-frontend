import { describe, expect, it } from 'vitest';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  projectWorldGeometry,
  type CountryFeatureProperties,
} from '../geo/useWorldGeometry';

const square = (): Geometry => ({
  type: 'Polygon',
  coordinates: [
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
  ],
});

function collection(
  entries: ReadonlyArray<{ id: string; name: string }>,
): FeatureCollection<Geometry, CountryFeatureProperties> {
  return {
    type: 'FeatureCollection',
    features: entries.map((entry) => ({
      type: 'Feature',
      id: entry.id,
      properties: { iso3: entry.id, name: entry.name },
      geometry: square(),
    })),
  };
}

describe('US state geometry', () => {
  const world = collection([
    { id: 'USA', name: 'United States' },
    { id: 'CAN', name: 'Canada' },
  ]);
  const states = collection([
    { id: 'CA', name: 'California' },
    { id: 'TX', name: 'Texas' },
  ]);

  it('projects state polygons and drops the United States from the catalog', () => {
    const bundle = projectWorldGeometry(world, 'naturalEarth1', states);

    expect(bundle.states.map((state) => state.iso3)).toEqual(['CA', 'TX']);
    expect(bundle.states.every((state) => state.d.length > 0)).toBe(true);
    expect(bundle.countries.map((country) => country.iso3)).toContain('USA');
    expect(bundle.catalog.some((item) => item.iso3 === 'USA')).toBe(false);
    expect(bundle.catalog.some((item) => item.iso3 === 'CA')).toBe(true);
    expect(bundle.nameByIso3.get('TX')).toBe('Texas');
  });

  it('keeps the world-only catalog when states are not requested', () => {
    const bundle = projectWorldGeometry(world, 'naturalEarth1');

    expect(bundle.states).toEqual([]);
    expect(bundle.catalog.some((item) => item.iso3 === 'USA')).toBe(true);
    expect(bundle.catalog.some((item) => item.iso3 === 'CA')).toBe(false);
  });
});
