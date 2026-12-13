import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  NORTH_AMERICA_MAP_FRAME,
  NORTH_AMERICA_MICROSTATE_IDS,
  NORTH_AMERICA_REGION_COUNT,
  NORTH_AMERICA_REGION_IDS,
  buildNorthAmericaFeatureCollection,
} from '../geo/northAmerica';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  NORTH_AMERICA_PROJECT_OPTIONS,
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

const EXPECTED_NORTH_AMERICA_IDS = [
  'ABW', 'AIA', 'ATG', 'BES', 'BHS', 'BLM', 'BLZ', 'BMU',
  'BRB', 'CAN', 'CRI', 'CUB', 'CUW', 'CYM', 'DMA', 'DOM',
  'GLP', 'GRD', 'GRL', 'GTM', 'HND', 'HTI', 'JAM', 'KNA',
  'LCA', 'MAF', 'MEX', 'MSR', 'MTQ', 'NIC', 'PAN', 'PRI',
  'SLV', 'SPM', 'SXM', 'TCA', 'TTO', 'USA', 'VCT', 'VGB',
  'VIR',
];

describe('North America base map', () => {
  it('matches the canonical 41-region list shared with the backend', () => {
    expect([...NORTH_AMERICA_REGION_IDS].sort()).toEqual(
      [...EXPECTED_NORTH_AMERICA_IDS].sort(),
    );
    expect(NORTH_AMERICA_REGION_COUNT).toBe(41);
    expect(NORTH_AMERICA_MICROSTATE_IDS.size).toBe(12);
  });

  it('extracts Guadeloupe, Martinique, and the Caribbean Netherlands from their parents', () => {
    const naFc = buildNorthAmericaFeatureCollection(worldFc);
    const ids = naFc.features.map((entry) => String(entry.id ?? entry.properties?.iso3 ?? ''));
    expect(ids.sort()).toEqual([...EXPECTED_NORTH_AMERICA_IDS].sort());
    expect(ids).not.toContain('FRA');
    expect(ids).not.toContain('GUF');

    const bounds = (iso3: string) => {
      const entry = naFc.features.find(
        (candidate) => String(candidate.id ?? candidate.properties?.iso3 ?? '') === iso3,
      );
      if (!entry) return null;
      const coordinates =
        entry.geometry.type === 'Polygon'
          ? entry.geometry.coordinates.flat()
          : entry.geometry.type === 'MultiPolygon'
            ? entry.geometry.coordinates.flat(2)
            : [];
      return {
        west: Math.min(...coordinates.map(([longitude]) => longitude)),
        east: Math.max(...coordinates.map(([longitude]) => longitude)),
        south: Math.min(...coordinates.map(([, latitude]) => latitude)),
        north: Math.max(...coordinates.map(([, latitude]) => latitude)),
      };
    };
    const martinique = bounds('MTQ');
    expect(martinique).not.toBeNull();
    expect(martinique?.south).toBeGreaterThan(14);
    expect(martinique?.north).toBeLessThan(15);
    const guadeloupe = bounds('GLP');
    expect(guadeloupe).not.toBeNull();
    expect(guadeloupe?.south).toBeGreaterThan(15);
    expect(guadeloupe?.north).toBeLessThan(17);
    const caribbeanNetherlands = bounds('BES');
    expect(caribbeanNetherlands).not.toBeNull();
    expect(caribbeanNetherlands?.south).toBeGreaterThan(11);
    expect(caribbeanNetherlands?.north).toBeLessThan(18);
  });

  it('projects all 41 regions inside the viewport with Caribbean pins', () => {
    const bundle = projectWorldGeometry(
      buildNorthAmericaFeatureCollection(worldFc),
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      NORTH_AMERICA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(41);
    expect(bundle.catalog).toHaveLength(41);
    expect(bundle.catalog.every((item) => item.continent === 'north-america')).toBe(true);
    expect(bundle.microstatePins).toHaveLength(12);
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
    expect(bundle.labelCandidates).toHaveLength(41);
  });

  it('frames Alaska through Greenland without including South America', () => {
    expect(NORTH_AMERICA_MAP_FRAME.west).toBeLessThanOrEqual(-165);
    expect(NORTH_AMERICA_MAP_FRAME.east).toBeLessThanOrEqual(-10);
    expect(NORTH_AMERICA_MAP_FRAME.south).toBeGreaterThanOrEqual(5);
    expect(NORTH_AMERICA_MAP_FRAME.north).toBeGreaterThanOrEqual(80);
  });
});
