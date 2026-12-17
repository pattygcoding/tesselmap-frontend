import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { POLAND_MAP_FRAME, POLAND_REGION_COUNT } from '@/geo/poland';
import {
  POLAND_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const polandTopo = JSON.parse(
  readFileSync(resolve(base, 'poland-voivodeships-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const polandFc = feature(
  polandTopo,
  polandTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Poland base map', () => {
  it('contains the 16 voivodeships as PL-* regions with the current numeric ISO codes', () => {
    expect(POLAND_REGION_COUNT).toBe(16);
    expect(polandFc.features).toHaveLength(16);
    const ids = polandFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual([
      'PL-30',
      'PL-04',
      'PL-12',
      'PL-02',
      'PL-06',
      'PL-08',
      'PL-10',
      'PL-14',
      'PL-16',
      'PL-18',
      'PL-20',
      'PL-22',
      'PL-24',
      'PL-26',
      'PL-28',
      'PL-32',
    ]);
    expect(new Set(ids).size).toBe(16);
    expect(ids).not.toContain('POL');
    // The pre-2018 ISO letter codes from the boundary source never reach the map.
    for (const letterCode of [
      'PL-DS',
      'PL-KP',
      'PL-LB',
      'PL-LD',
      'PL-LU',
      'PL-MA',
      'PL-MZ',
      'PL-OP',
      'PL-PD',
      'PL-PK',
      'PL-PM',
      'PL-SK',
      'PL-SL',
      'PL-WN',
      'PL-WP',
      'PL-ZP',
    ]) {
      expect(ids, letterCode).not.toContain(letterCode);
    }
    for (const entry of polandFc.features) {
      expect(entry.properties.parentIso3).toBe('POL');
      expect(entry.properties.iso3).toMatch(/^PL-\d{2}$/);
    }
    const names = Object.fromEntries(
      polandFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['PL-02']).toBe('Lower Silesian');
    expect(names['PL-04']).toBe('Kuyavian-Pomeranian');
    expect(names['PL-06']).toBe('Lublin');
    expect(names['PL-08']).toBe('Lubusz');
    expect(names['PL-10']).toBe('Łódź');
    expect(names['PL-12']).toBe('Lesser Poland');
    expect(names['PL-14']).toBe('Masovian');
    expect(names['PL-16']).toBe('Opole');
    expect(names['PL-18']).toBe('Podkarpackie');
    expect(names['PL-20']).toBe('Podlaskie');
    expect(names['PL-22']).toBe('Pomeranian');
    expect(names['PL-24']).toBe('Silesian');
    expect(names['PL-26']).toBe('Świętokrzyskie');
    expect(names['PL-28']).toBe('Warmian-Masurian');
    expect(names['PL-30']).toBe('Greater Poland');
    expect(names['PL-32']).toBe('West Pomeranian');
  });

  it('uses d3-safe winding: every voivodeship is smaller than a hemisphere', () => {
    for (const entry of polandFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every voivodeship inside the fitted viewport without invalid paths', () => {
    expect(POLAND_MAP_FRAME).toEqual({ west: 13.7, south: 48.6, east: 24.6, north: 55.2 });
    const bundle = projectWorldGeometry(
      polandFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      POLAND_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(16);
    expect(bundle.catalog).toHaveLength(16);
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
    // The smallest voivodeships (Opole, Świętokrzyskie) can be skipped by label placement,
    // but the large ones are always candidates.
    expect(bundle.labelCandidates.length).toBeGreaterThanOrEqual(12);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'PL-14')).toBe(true);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'PL-02')).toBe(true);
  });
});
