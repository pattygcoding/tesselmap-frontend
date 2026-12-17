import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { EGYPT_MAP_FRAME, EGYPT_REGION_COUNT } from '@/geo/egypt';
import {
  EGYPT_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const egyptTopo = JSON.parse(
  readFileSync(resolve(base, 'egypt-governorates-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const egyptFc = feature(
  egyptTopo,
  egyptTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Egypt base map', () => {
  it('contains the 27 governorates as EG-* regions', () => {
    expect(EGYPT_REGION_COUNT).toBe(27);
    expect(egyptFc.features).toHaveLength(27);
    const ids = egyptFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'EG-ALX',
        'EG-ASN',
        'EG-BA',
        'EG-C',
        'EG-GZ',
        'EG-JS',
        'EG-LX',
        'EG-MT',
        'EG-SIN',
        'EG-WAD',
      ]),
    );
    expect(new Set(ids).size).toBe(27);
    expect(ids).not.toContain('EGY');
    for (const entry of egyptFc.features) {
      expect(entry.properties.parentIso3).toBe('EGY');
      // Governorate ids are ISO 3166-2 codes: EG-C (Cairo) through EG-WAD (New Valley).
      expect(entry.properties.iso3).toMatch(/^EG-[A-Z]{1,3}$/);
    }
    const names = Object.fromEntries(
      egyptFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['EG-C']).toBe('Cairo');
    expect(names['EG-ALX']).toBe('Alexandria');
    expect(names['EG-LX']).toBe('Luxor');
    expect(names['EG-BA']).toBe('Red Sea');
    expect(names['EG-SHR']).toBe('Sharqia');
    expect(names['EG-WAD']).toBe('New Valley');
  });

  it('uses d3-safe winding: every governorate is smaller than a hemisphere', () => {
    for (const entry of egyptFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every governorate inside the fitted viewport without invalid paths', () => {
    expect(EGYPT_MAP_FRAME).toEqual({ west: 24.5, south: 21.7, east: 37.1, north: 31.9 });
    const bundle = projectWorldGeometry(
      egyptFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      EGYPT_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(27);
    expect(bundle.catalog).toHaveLength(27);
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
    expect(bundle.labelCandidates).toHaveLength(27);
  });
});
