import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { NORWAY_MAP_FRAME, NORWAY_REGION_COUNT } from '@/geo/norway';
import {
  NORWAY_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const norwayTopo = JSON.parse(
  readFileSync(resolve(base, 'norway-counties-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const norwayFc = feature(
  norwayTopo,
  norwayTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Norway base map', () => {
  it('contains the 15 counties of the 2024 structure as NO-* regions', () => {
    expect(NORWAY_REGION_COUNT).toBe(15);
    expect(norwayFc.features).toHaveLength(15);
    const ids = norwayFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual([
      'NO-42',
      'NO-32',
      'NO-33',
      'NO-56',
      'NO-34',
      'NO-15',
      'NO-18',
      'NO-03',
      'NO-11',
      'NO-40',
      'NO-55',
      'NO-50',
      'NO-39',
      'NO-46',
      'NO-31',
    ]);
    expect(ids).not.toContain('NOR');
    // No pre-2018 or 2020–2023 county codes survive the dissolve.
    for (const retired of [
      'NO-01',
      'NO-02',
      'NO-04',
      'NO-05',
      'NO-06',
      'NO-07',
      'NO-08',
      'NO-09',
      'NO-10',
      'NO-12',
      'NO-14',
      'NO-16',
      'NO-17',
      'NO-19',
      'NO-20',
      'NO-30',
      'NO-38',
      'NO-54',
      'NO-21',
    ]) {
      expect(ids, retired).not.toContain(retired);
    }
    for (const entry of norwayFc.features) {
      expect(entry.properties.parentIso3).toBe('NOR');
      expect(entry.properties.iso3).toMatch(/^NO-\d{2}$/);
    }
    const names = Object.fromEntries(
      norwayFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['NO-42']).toBe('Agder');
    expect(names['NO-32']).toBe('Akershus');
    expect(names['NO-33']).toBe('Buskerud');
    expect(names['NO-56']).toBe('Finnmark');
    expect(names['NO-34']).toBe('Innlandet');
    expect(names['NO-15']).toBe('Møre og Romsdal');
    expect(names['NO-18']).toBe('Nordland');
    expect(names['NO-03']).toBe('Oslo');
    expect(names['NO-11']).toBe('Rogaland');
    expect(names['NO-40']).toBe('Telemark');
    expect(names['NO-55']).toBe('Troms');
    expect(names['NO-50']).toBe('Trøndelag');
    expect(names['NO-39']).toBe('Vestfold');
    expect(names['NO-46']).toBe('Vestland');
    expect(names['NO-31']).toBe('Østfold');
  });

  it('uses d3-safe winding: every county is smaller than a hemisphere', () => {
    for (const entry of norwayFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every county inside the fitted viewport without invalid paths', () => {
    expect(NORWAY_MAP_FRAME).toEqual({ west: 4.2, south: 57.6, east: 31.6, north: 71.5 });
    const bundle = projectWorldGeometry(
      norwayFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      NORWAY_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(15);
    expect(bundle.catalog).toHaveLength(15);
    expect(bundle.microstatePins).toHaveLength(0);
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
    // Oslo and the smallest southern counties can be skipped by label placement, but the
    // large counties are always candidates.
    expect(bundle.labelCandidates.length).toBeGreaterThanOrEqual(10);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'NO-50')).toBe(true);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'NO-34')).toBe(true);
  });
});
