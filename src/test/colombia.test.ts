import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { COLOMBIA_MAP_FRAME, COLOMBIA_REGION_COUNT } from '@/geo/colombia';
import {
  COLOMBIA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const colombiaTopo = JSON.parse(
  readFileSync(resolve(base, 'colombia-departments-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const colombiaFc = feature(
  colombiaTopo,
  colombiaTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Colombia base map', () => {
  it('contains the 32 departments plus Bogotá D.C. as CO-* regions', () => {
    expect(COLOMBIA_REGION_COUNT).toBe(33);
    expect(colombiaFc.features).toHaveLength(33);
    const ids = colombiaFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'CO-AMA',
        'CO-ANT',
        'CO-ATL',
        'CO-BOY',
        'CO-CUN',
        'CO-DC',
        'CO-LAG',
        'CO-SAP',
        'CO-VAC',
        'CO-VID',
      ]),
    );
    expect(new Set(ids).size).toBe(33);
    expect(ids).not.toContain('COL');
    // Natural Earth's unnamed placeholder island (CO-X01~) is dropped.
    expect(ids).not.toContain('CO-X01~');
    for (const entry of colombiaFc.features) {
      expect(entry.properties.parentIso3).toBe('COL');
      // Department codes are 3 letters; Bogotá D.C. is the 2-letter CO-DC.
      expect(entry.properties.iso3).toMatch(/^CO-[A-Z]{2,3}$/);
    }
    const names = Object.fromEntries(
      colombiaFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['CO-DC']).toBe('Bogotá D.C.');
    expect(names['CO-CUN']).toBe('Cundinamarca');
    expect(names['CO-ATL']).toBe('Atlántico');
    expect(names['CO-SAP']).toBe('San Andrés y Providencia');
    expect(names['CO-QUI']).toBe('Quindío');
    expect(names['CO-VAU']).toBe('Vaupés');
    expect(names['CO-NSA']).toBe('Norte de Santander');
  });

  it('uses d3-safe winding: every division is smaller than a hemisphere', () => {
    for (const entry of colombiaFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every division inside the fitted viewport without invalid paths', () => {
    expect(COLOMBIA_MAP_FRAME).toEqual({ west: -82.1, south: -4.5, east: -66.6, north: 13.9 });
    const bundle = projectWorldGeometry(
      colombiaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      COLOMBIA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(33);
    expect(bundle.catalog).toHaveLength(33);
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
    expect(bundle.labelCandidates).toHaveLength(33);
  });
});
