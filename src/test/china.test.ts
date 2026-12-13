import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { CHINA_MAP_FRAME, CHINA_REGION_COUNT } from '../geo/china';
import {
  CHINA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const chinaTopo = JSON.parse(
  readFileSync(resolve(base, 'china-provinces-50m-iso3166.json'), 'utf8'),
) as Topology<{ provinces: GeometryCollection<SubdivisionFeatureProperties> }>;

const chinaFc = feature(
  chinaTopo,
  chinaTopo.objects.provinces,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('China base map', () => {
  it('contains the 31 mainland provincial-level divisions as CN-* regions', () => {
    expect(CHINA_REGION_COUNT).toBe(31);
    expect(chinaFc.features).toHaveLength(31);
    const ids = chinaFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['CN-AH', 'CN-BJ', 'CN-GD', 'CN-HI', 'CN-XJ', 'CN-XZ']),
    );
    expect(new Set(ids).size).toBe(31);
    expect(ids).not.toContain('CHN');
    // Taiwan, Hong Kong, and Macau are separate world-map regions, not mainland divisions.
    expect(ids).not.toContain('CN-TW');
    expect(ids).not.toContain('CN-HK');
    expect(ids).not.toContain('CN-MO');
    for (const entry of chinaFc.features) {
      expect(entry.properties.parentIso3).toBe('CHN');
    }
  });

  it('uses d3-safe winding: every division is smaller than a hemisphere', () => {
    for (const entry of chinaFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every division inside the fitted viewport without invalid paths', () => {
    expect(CHINA_MAP_FRAME).toEqual({ west: 73, south: 18, east: 135, north: 54 });
    const bundle = projectWorldGeometry(
      chinaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      CHINA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(31);
    expect(bundle.catalog).toHaveLength(31);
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
    expect(bundle.labelCandidates).toHaveLength(31);
  });
});
