import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  ASIA_MICROSTATE_IDS,
  ASIA_REGION_COUNT,
  ASIA_REGION_IDS,
  buildAsiaFeatureCollection,
} from '../geo/asia';
import {
  ASIA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  createWorldProjection,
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

const EXPECTED_ASIA_IDS = [
  'AFG', 'ARE', 'ARM', 'AZE', 'BGD', 'BHR', 'BRN', 'BTN',
  'CHN', 'CYP', 'GEO', 'HKG', 'IDN', 'IND', 'IRN', 'IRQ',
  'ISR', 'JOR', 'JPN', 'KAZ', 'KGZ', 'KHM', 'KOR', 'KWT',
  'LAO', 'LBN', 'LKA', 'MAC', 'MDV', 'MMR', 'MNG', 'MYS',
  'NPL', 'OMN', 'PAK', 'PHL', 'PRK', 'PSE', 'QAT', 'RUS',
  'SAU', 'SGP', 'SYR', 'THA', 'TJK', 'TKM', 'TLS', 'TUR',
  'TWN', 'UZB', 'VNM', 'YEM',
];

describe('Asia base map', () => {
  it('matches the canonical 52-region list shared with the backend', () => {
    expect([...ASIA_REGION_IDS].sort()).toEqual([...EXPECTED_ASIA_IDS].sort());
    expect(ASIA_REGION_COUNT).toBe(52);
    expect(ASIA_MICROSTATE_IDS.size).toBe(6);
    expect(ASIA_REGION_IDS.has('RUS')).toBe(true);
  });

  it('includes every Asian polygon plus Russia', () => {
    const asiaFc = buildAsiaFeatureCollection(worldFc);
    const ids = asiaFc.features.map((entry) =>
      String(entry.id ?? entry.properties?.iso3 ?? ''),
    );
    expect(ids.sort()).toEqual([...EXPECTED_ASIA_IDS].sort());
    expect(ids).toContain('RUS');
    expect(ids).not.toContain('FRA');
  });

  it('projects all 52 regions inside the viewport with small-state pins', () => {
    const bundle = projectWorldGeometry(
      buildAsiaFeatureCollection(worldFc),
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      ASIA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(52);
    expect(bundle.catalog).toHaveLength(52);
    expect(bundle.microstatePins).toHaveLength(6);
    // Russia stays in the world map's Europe bucket.
    expect(bundle.catalog.find((item) => item.iso3 === 'RUS')?.continent).toBe('europe');
    expect(
      bundle.catalog
        .filter((item) => item.iso3 !== 'RUS')
        .every((item) => item.continent === 'asia'),
    ).toBe(true);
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
    expect(bundle.labelCandidates).toHaveLength(52);
  });

  it('fits the region shapes to the viewport instead of a wide empty frame', () => {
    const asiaFc = buildAsiaFeatureCollection(worldFc);
    const projection = createWorldProjection(
      'naturalEarth1',
      asiaFc,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      false,
      ASIA_PROJECT_OPTIONS,
    );
    const bounds = geoPath(projection).bounds(asiaFc);
    const width = bounds[1][0] - bounds[0][0];
    const height = bounds[1][1] - bounds[0][1];
    // The region fills the padded viewport height; the old rectangular frame left it at ~66%.
    expect(height).toBeGreaterThan((MAP_VIEWBOX_HEIGHT - MAP_PADDING * 2) * 0.95);
    expect(width).toBeGreaterThan(MAP_VIEWBOX_WIDTH * 0.55);
    expect(width).toBeLessThanOrEqual(MAP_VIEWBOX_WIDTH - MAP_PADDING * 2 + 1);
  });
});
