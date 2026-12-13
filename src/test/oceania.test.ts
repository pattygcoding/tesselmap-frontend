import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  OCEANIA_MAP_ROTATION,
  OCEANIA_MICROSTATE_IDS,
  OCEANIA_REGION_COUNT,
  OCEANIA_REGION_IDS,
  buildOceaniaFeatureCollection,
} from '../geo/oceania';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  OCEANIA_PROJECT_OPTIONS,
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

const EXPECTED_OCEANIA_IDS = [
  'ASM', 'AUS', 'COK', 'FJI', 'FSM', 'GUM', 'KIR', 'MHL',
  'MNP', 'NCL', 'NFK', 'NIU', 'NRU', 'NZL', 'PLW', 'PNG',
  'PYF', 'SLB', 'TON', 'TUV', 'VUT', 'WLF', 'WSM',
];

describe('Oceania base map', () => {
  it('matches the canonical 23-region list shared with the backend', () => {
    expect([...OCEANIA_REGION_IDS].sort()).toEqual([...EXPECTED_OCEANIA_IDS].sort());
    expect(OCEANIA_REGION_COUNT).toBe(23);
    expect(OCEANIA_MICROSTATE_IDS.size).toBe(8);
    expect(OCEANIA_REGION_IDS.has('TUV')).toBe(true);
  });

  it('projects all 23 regions inside a Pacific-centered viewport', () => {
    const bundle = projectWorldGeometry(
      buildOceaniaFeatureCollection(worldFc),
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      OCEANIA_PROJECT_OPTIONS,
    );

    // Tuvalu is pin-only in the bundled topology.
    expect(bundle.countries).toHaveLength(22);
    expect(bundle.catalog).toHaveLength(23);
    expect(bundle.microstatePins).toHaveLength(8);
    expect(bundle.catalog.some((item) => item.iso3 === 'TUV')).toBe(true);
    expect(bundle.catalog.every((item) => item.continent === 'oceania')).toBe(true);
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
    for (const pin of bundle.microstatePins) {
      expect(pin.x, `${pin.iso3} pin x`).toBeGreaterThanOrEqual(0);
      expect(pin.x, `${pin.iso3} pin x`).toBeLessThanOrEqual(MAP_VIEWBOX_WIDTH);
      expect(pin.y, `${pin.iso3} pin y`).toBeGreaterThanOrEqual(0);
      expect(pin.y, `${pin.iso3} pin y`).toBeLessThanOrEqual(MAP_VIEWBOX_HEIGHT);
    }

    // The rotation puts western Pacific islands on the left and French Polynesia on the right.
    const x = (iso3: string) =>
      bundle.labelCandidates.find((label) => label.iso3 === iso3)?.x ?? Number.NaN;
    expect(x('AUS')).toBeLessThan(x('PYF'));
    expect(x('PLW')).toBeLessThan(x('PYF'));
    expect(Number.isNaN(x('AUS'))).toBe(false);
    expect(Number.isNaN(x('PYF'))).toBe(false);
    // The fitted content uses a broad slice of the viewport rather than collapsing into a corner.
    const xs = bundle.labelCandidates.map((label) => label.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(MAP_VIEWBOX_WIDTH * 0.4);
  });

  it('centers the projection on the 180° meridian', () => {
    expect(OCEANIA_MAP_ROTATION).toEqual([-180, 0]);
  });
});
