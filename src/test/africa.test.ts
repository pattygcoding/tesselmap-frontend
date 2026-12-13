import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  AFRICA_MAP_FRAME,
  AFRICA_MICROSTATE_IDS,
  AFRICA_REGION_COUNT,
  AFRICA_REGION_IDS,
  buildAfricaFeatureCollection,
} from '../geo/africa';
import {
  AFRICA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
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

const EXPECTED_AFRICA_IDS = [
  'AGO', 'BDI', 'BEN', 'BFA', 'BWA', 'CAF', 'CIV', 'CMR',
  'COD', 'COG', 'COM', 'CPV', 'DJI', 'DZA', 'EGY', 'ERI',
  'ESH', 'ETH', 'GAB', 'GHA', 'GIN', 'GMB', 'GNB', 'GNQ',
  'KEN', 'LBR', 'LBY', 'LSO', 'MAR', 'MDG', 'MLI', 'MOZ',
  'MRT', 'MUS', 'MWI', 'MYT', 'NAM', 'NER', 'NGA', 'RWA',
  'REU', 'SDN', 'SEN', 'SLE', 'SOM', 'SSD', 'STP', 'SWZ',
  'SYC', 'TCD', 'TGO', 'TUN', 'TZA', 'UGA', 'ZAF', 'ZMB',
  'ZWE',
];

describe('Africa base map', () => {
  it('matches the canonical 57-region list shared with the backend', () => {
    expect([...AFRICA_REGION_IDS].sort()).toEqual([...EXPECTED_AFRICA_IDS].sort());
    expect(AFRICA_REGION_COUNT).toBe(57);
    expect(AFRICA_MICROSTATE_IDS.size).toBe(5);
  });

  it('extracts Mayotte and Réunion from France and drops the rest of France', () => {
    const africaFc = buildAfricaFeatureCollection(worldFc);
    const ids = africaFc.features.map((entry) =>
      String(entry.id ?? entry.properties?.iso3 ?? ''),
    );
    expect(ids.sort()).toEqual([...EXPECTED_AFRICA_IDS].sort());
    expect(ids).not.toContain('FRA');
    expect(ids).not.toContain('GUF');

    for (const iso3 of ['MYT', 'REU']) {
      const entry = africaFc.features.find(
        (candidate) => String(candidate.id ?? candidate.properties?.iso3 ?? '') === iso3,
      );
      expect(entry, iso3).toBeDefined();
      expect(entry?.geometry.type === 'Polygon' || entry?.geometry.type === 'MultiPolygon').toBe(
        true,
      );
    }
  });

  it('projects all 57 regions inside the viewport with island pins', () => {
    const bundle = projectWorldGeometry(
      buildAfricaFeatureCollection(worldFc),
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      AFRICA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(57);
    expect(bundle.catalog).toHaveLength(57);
    expect(bundle.catalog.every((item) => item.continent === 'africa')).toBe(true);
    expect(bundle.microstatePins).toHaveLength(5);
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
    expect(bundle.labelCandidates).toHaveLength(57);
  });

  it('frames the Mediterranean through the Cape and the Indian Ocean islands', () => {
    expect(AFRICA_MAP_FRAME.west).toBeLessThanOrEqual(-25);
    expect(AFRICA_MAP_FRAME.east).toBeGreaterThanOrEqual(57);
    expect(AFRICA_MAP_FRAME.south).toBeLessThanOrEqual(-35);
    expect(AFRICA_MAP_FRAME.north).toBeGreaterThanOrEqual(37);
  });
});
