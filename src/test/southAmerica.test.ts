import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  SOUTH_AMERICA_MAP_FRAME,
  SOUTH_AMERICA_REGION_COUNT,
  SOUTH_AMERICA_REGION_IDS,
  buildSouthAmericaFeatureCollection,
} from '../geo/southAmerica';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  SOUTH_AMERICA_PROJECT_OPTIONS,
  projectWorldGeometry,
  type CountryFeatureProperties,
} from '../geo/useWorldGeometry';

const topoPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/topo/world-50m-iso3.json',
);

const topo = JSON.parse(readFileSync(topoPath, 'utf8')) as Topology<{
  countries: GeometryCollection<CountryFeatureProperties>;
}>;

const worldFc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<
  Geometry,
  CountryFeatureProperties
>;

const EXPECTED_SOUTH_AMERICA_IDS = [
  'ARG', 'BOL', 'BRA', 'CHL', 'COL', 'ECU', 'FLK', 'GUF',
  'GUY', 'PRY', 'PER', 'SUR', 'URY', 'VEN',
];

describe('South America base map', () => {
  it('matches the canonical 14-region list shared with the backend', () => {
    expect([...SOUTH_AMERICA_REGION_IDS].sort()).toEqual([...EXPECTED_SOUTH_AMERICA_IDS].sort());
    expect(SOUTH_AMERICA_REGION_COUNT).toBe(14);
    expect(SOUTH_AMERICA_REGION_IDS.has('GUF')).toBe(true);
  });

  it('extracts French Guiana from France and includes every other region polygon', () => {
    const saFc = buildSouthAmericaFeatureCollection(worldFc);
    const ids = saFc.features.map((entry) => String(entry.id ?? entry.properties?.iso3 ?? ''));
    expect(ids.sort()).toEqual([...EXPECTED_SOUTH_AMERICA_IDS].sort());
    // France itself is replaced by its Guiana polygon.
    expect(ids).not.toContain('FRA');

    const guiana = saFc.features.find(
      (entry) => String(entry.id ?? entry.properties?.iso3 ?? '') === 'GUF',
    );
    expect(guiana).toBeDefined();
    expect(guiana?.properties?.name).toBe('French Guiana');
    const coordinates =
      guiana?.geometry.type === 'Polygon'
        ? guiana.geometry.coordinates.flat()
        : guiana?.geometry.type === 'MultiPolygon'
          ? guiana.geometry.coordinates.flat(2)
          : [];
    const longitudes = coordinates.map(([longitude]) => longitude);
    const latitudes = coordinates.map(([, latitude]) => latitude);
    expect(Math.min(...longitudes)).toBeGreaterThan(-56);
    expect(Math.max(...longitudes)).toBeLessThan(-50);
    expect(Math.min(...latitudes)).toBeGreaterThan(1);
    expect(Math.max(...latitudes)).toBeLessThan(7);
  });

  it('projects all 14 regions inside the viewport with no invalid paths', () => {
    const bundle = projectWorldGeometry(
      buildSouthAmericaFeatureCollection(worldFc),
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      SOUTH_AMERICA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(14);
    expect(bundle.catalog).toHaveLength(14);
    expect(bundle.microstatePins).toHaveLength(0);
    expect(bundle.catalog.every((item) => item.continent === 'south-america')).toBe(true);
    for (const country of bundle.countries) {
      expect(country.d.length, country.iso3).toBeGreaterThan(0);
      expect(country.d.includes('NaN'), country.iso3).toBe(false);
    }
    for (const label of bundle.labelCandidates) {
      expect(label.x, `${label.iso3} label x`).toBeGreaterThanOrEqual(0);
      expect(label.x, `${label.iso3} label x`).toBeLessThanOrEqual(MAP_VIEWBOX_WIDTH);
      expect(label.y, `${label.iso3} label y`).toBeGreaterThanOrEqual(0);
      expect(label.y, `${label.iso3} label y`).toBeLessThanOrEqual(MAP_VIEWBOX_HEIGHT);
    }
    expect(bundle.labelCandidates).toHaveLength(14);
  });

  it('frames the continent without dragging in Central America or Antarctica', () => {
    expect(SOUTH_AMERICA_MAP_FRAME.west).toBeLessThan(-80);
    expect(SOUTH_AMERICA_MAP_FRAME.east).toBeLessThanOrEqual(-30);
    expect(SOUTH_AMERICA_MAP_FRAME.south).toBeLessThanOrEqual(-55);
    expect(SOUTH_AMERICA_MAP_FRAME.north).toBeGreaterThanOrEqual(12);
  });
});
