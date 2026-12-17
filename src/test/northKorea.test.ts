import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { NORTH_KOREA_MAP_FRAME, NORTH_KOREA_REGION_COUNT } from '@/geo/northKorea';
import {
  NORTH_KOREA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const northKoreaTopo = JSON.parse(
  readFileSync(resolve(base, 'north-korea-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const northKoreaFc = feature(
  northKoreaTopo,
  northKoreaTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('North Korea base map', () => {
  it('contains the 11 first-level divisions as KP-* regions', () => {
    expect(NORTH_KOREA_REGION_COUNT).toBe(11);
    expect(northKoreaFc.features).toHaveLength(11);
    const ids = northKoreaFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'KP-01',
        'KP-02',
        'KP-03',
        'KP-04',
        'KP-05',
        'KP-06',
        'KP-07',
        'KP-08',
        'KP-09',
        'KP-10',
        'KP-13',
      ]),
    );
    expect(new Set(ids).size).toBe(11);
    expect(ids).not.toContain('PRK');
    for (const entry of northKoreaFc.features) {
      expect(entry.properties.parentIso3).toBe('PRK');
      expect(entry.properties.iso3).toMatch(/^KP-\d{2}$/);
    }
    const names = Object.fromEntries(
      northKoreaFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['KP-01']).toBe('Pyongyang');
    expect(names['KP-04']).toBe('Chagang');
    expect(names['KP-07']).toBe('Kangwon');
    expect(names['KP-10']).toBe('Ryanggang');
    expect(names['KP-13']).toBe('Rason');
    expect(names['KP-09']).toBe('North Hamgyong');
    expect(names['KP-02']).toBe('South Pyongan');
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of northKoreaFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(NORTH_KOREA_MAP_FRAME).toEqual({ west: 123.8, south: 37.3, east: 131.1, north: 43.4 });
    const bundle = projectWorldGeometry(
      northKoreaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      NORTH_KOREA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(11);
    expect(bundle.catalog).toHaveLength(11);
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
    expect(bundle.labelCandidates).toHaveLength(11);
  });
});
