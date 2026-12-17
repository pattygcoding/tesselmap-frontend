import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { SOUTH_KOREA_MAP_FRAME, SOUTH_KOREA_REGION_COUNT } from '@/geo/southKorea';
import {
  SOUTH_KOREA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const southKoreaTopo = JSON.parse(
  readFileSync(resolve(base, 'south-korea-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const southKoreaFc = feature(
  southKoreaTopo,
  southKoreaTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('South Korea base map', () => {
  it('contains the 17 first-level divisions as KR-* regions', () => {
    expect(SOUTH_KOREA_REGION_COUNT).toBe(17);
    expect(southKoreaFc.features).toHaveLength(17);
    const ids = southKoreaFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'KR-11',
        'KR-26',
        'KR-27',
        'KR-28',
        'KR-29',
        'KR-30',
        'KR-31',
        'KR-41',
        'KR-42',
        'KR-43',
        'KR-44',
        'KR-45',
        'KR-46',
        'KR-47',
        'KR-48',
        'KR-49',
        'KR-50',
      ]),
    );
    expect(new Set(ids).size).toBe(17);
    expect(ids).not.toContain('KOR');
    for (const entry of southKoreaFc.features) {
      expect(entry.properties.parentIso3).toBe('KOR');
      expect(entry.properties.iso3).toMatch(/^KR-\d{2}$/);
    }
    const names = Object.fromEntries(
      southKoreaFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['KR-11']).toBe('Seoul');
    expect(names['KR-26']).toBe('Busan');
    expect(names['KR-41']).toBe('Gyeonggi');
    expect(names['KR-42']).toBe('Gangwon');
    expect(names['KR-49']).toBe('Jeju');
    expect(names['KR-50']).toBe('Sejong');
    expect(names['KR-43']).toBe('North Chungcheong');
    expect(names['KR-46']).toBe('South Jeolla');
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of southKoreaFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(SOUTH_KOREA_MAP_FRAME).toEqual({ west: 124.2, south: 32.9, east: 131.3, north: 38.9 });
    const bundle = projectWorldGeometry(
      southKoreaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      SOUTH_KOREA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(17);
    expect(bundle.catalog).toHaveLength(17);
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
    expect(bundle.labelCandidates).toHaveLength(17);
  });
});
