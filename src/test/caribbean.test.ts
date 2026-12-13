import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  CARIBBEAN_MAP_FRAME,
  CARIBBEAN_MICROSTATE_IDS,
  CARIBBEAN_REGION_COUNT,
  CARIBBEAN_REGION_IDS,
  buildCaribbeanFeatureCollection,
} from '../geo/caribbean';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  CARIBBEAN_PROJECT_OPTIONS,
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

const EXPECTED_CARIBBEAN_IDS = [
  'ABW', 'AIA', 'ATG', 'BES', 'BHS', 'BLM', 'BRB', 'CUB',
  'CUW', 'CYM', 'DMA', 'DOM', 'GLP', 'GRD', 'HTI', 'JAM',
  'KNA', 'LCA', 'MAF', 'MSR', 'MTQ', 'PRI', 'SXM', 'TCA',
  'TTO', 'VCT', 'VGB', 'VIR',
];

describe('Caribbean base map', () => {
  it('matches the canonical 28-region list shared with the backend', () => {
    expect([...CARIBBEAN_REGION_IDS].sort()).toEqual([...EXPECTED_CARIBBEAN_IDS].sort());
    expect(CARIBBEAN_REGION_COUNT).toBe(28);
    expect(CARIBBEAN_MICROSTATE_IDS.size).toBe(11);
  });

  it('extracts Guadeloupe, Martinique, and the Caribbean Netherlands', () => {
    const caribbeanFc = buildCaribbeanFeatureCollection(worldFc);
    const ids = caribbeanFc.features.map((entry) =>
      String(entry.id ?? entry.properties?.iso3 ?? ''),
    );
    expect(ids.sort()).toEqual([...EXPECTED_CARIBBEAN_IDS].sort());
    expect(ids).not.toContain('FRA');
    expect(ids).not.toContain('NLD');
    expect(ids).not.toContain('GUF');

    const parts = (iso3: string) => {
      const entry = caribbeanFc.features.find(
        (candidate) => String(candidate.id ?? candidate.properties?.iso3 ?? '') === iso3,
      );
      if (!entry) return null;
      if (entry.geometry.type === 'MultiPolygon') return entry.geometry.coordinates;
      if (entry.geometry.type === 'Polygon') return [entry.geometry.coordinates];
      return [];
    };
    expect(parts('MTQ')).toHaveLength(1);
    expect(parts('GLP')?.length).toBeGreaterThanOrEqual(3);
    expect(parts('BES')).toHaveLength(3);
  });

  it('projects all 28 islands inside the viewport with small-island pins', () => {
    const bundle = projectWorldGeometry(
      buildCaribbeanFeatureCollection(worldFc),
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      CARIBBEAN_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(28);
    expect(bundle.catalog).toHaveLength(28);
    expect(bundle.catalog.every((item) => item.continent === 'north-america')).toBe(true);
    expect(bundle.microstatePins).toHaveLength(11);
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
    expect(bundle.labelCandidates).toHaveLength(28);
  });

  it('frames the Bahamas through Trinidad without Bermuda or the mainland', () => {
    expect(CARIBBEAN_MAP_FRAME.west).toBeLessThanOrEqual(-85);
    expect(CARIBBEAN_MAP_FRAME.east).toBeLessThanOrEqual(-57);
    expect(CARIBBEAN_MAP_FRAME.south).toBeLessThanOrEqual(9);
    expect(CARIBBEAN_MAP_FRAME.north).toBeLessThanOrEqual(29);
  });
});
