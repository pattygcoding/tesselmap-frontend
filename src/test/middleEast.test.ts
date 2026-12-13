import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  MIDDLE_EAST_MAP_FRAME,
  MIDDLE_EAST_MICROSTATE_IDS,
  MIDDLE_EAST_REGION_COUNT,
  MIDDLE_EAST_REGION_IDS,
  buildMiddleEastFeatureCollection,
} from '../geo/middleEast';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  MIDDLE_EAST_PROJECT_OPTIONS,
  projectWorldGeometry,
  type CountryFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const worldTopo = JSON.parse(
  readFileSync(resolve(base, 'world-50m-iso3.json'), 'utf8'),
) as Topology<{ countries: GeometryCollection<CountryFeatureProperties> }>;

const worldFc = feature(
  worldTopo,
  worldTopo.objects.countries,
) as unknown as FeatureCollection<Geometry, CountryFeatureProperties>;

describe('Middle East base map', () => {
  it('filters the shared world topology down to the 17 countries', () => {
    expect(MIDDLE_EAST_REGION_COUNT).toBe(17);
    const fc = buildMiddleEastFeatureCollection(worldFc);
    expect(fc.features).toHaveLength(17);
    const ids = fc.features.map((entry) => String(entry.id ?? entry.properties.iso3));
    expect(new Set(ids).size).toBe(17);
    for (const code of ['SAU', 'IRN', 'ISR', 'PSE', 'EGY', 'TUR', 'CYP', 'YEM', 'BHR']) {
      expect(ids, code).toContain(code);
    }
    // Neighbors outside the definition stay off this map.
    expect(ids).not.toContain('LBY');
    expect(ids).not.toContain('GRC');
    expect(ids).not.toContain('PAK');
    expect(ids).not.toContain('AFG');
  });

  it('keeps Bahrain as the only callout pin', () => {
    expect([...MIDDLE_EAST_MICROSTATE_IDS]).toEqual(['BHR']);
    expect(MIDDLE_EAST_REGION_IDS.has('BHR')).toBe(true);
  });

  it('projects every country inside the fitted viewport without invalid paths', () => {
    expect(MIDDLE_EAST_MAP_FRAME).toEqual({ west: 24.5, south: 11.5, east: 64, north: 43 });
    const fc = buildMiddleEastFeatureCollection(worldFc);
    const bundle = projectWorldGeometry(
      fc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      MIDDLE_EAST_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(17);
    expect(bundle.catalog).toHaveLength(17);
    expect(bundle.microstatePins.map((pin) => pin.iso3)).toEqual(['BHR']);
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
    expect(bundle.labelCandidates).toHaveLength(17);
  });
});
