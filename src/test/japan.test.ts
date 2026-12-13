import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { JAPAN_MAP_FRAME, JAPAN_REGION_COUNT } from '../geo/japan';
import {
  JAPAN_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const japanTopo = JSON.parse(
  readFileSync(resolve(base, 'japan-prefectures-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const japanFc = feature(
  japanTopo,
  japanTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Japan base map', () => {
  it('contains the 47 prefectures as JP-* regions', () => {
    expect(JAPAN_REGION_COUNT).toBe(47);
    expect(japanFc.features).toHaveLength(47);
    const ids = japanFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['JP-01', 'JP-13', 'JP-27', 'JP-35', 'JP-46', 'JP-47']),
    );
    expect(new Set(ids).size).toBe(47);
    expect(ids).not.toContain('JPN');
    for (const entry of japanFc.features) {
      expect(entry.properties.parentIso3).toBe('JPN');
      expect(entry.properties.iso3).toMatch(/^JP-\d{2}$/);
    }
    const hokkaido = japanFc.features.find((entry) => entry.properties.iso3 === 'JP-01');
    expect(hokkaido?.properties.name).toBe('Hokkaido');
    const tokyo = japanFc.features.find((entry) => entry.properties.iso3 === 'JP-13');
    expect(tokyo?.properties.name).toBe('Tokyo');
    const okinawa = japanFc.features.find((entry) => entry.properties.iso3 === 'JP-47');
    expect(okinawa?.properties.name).toBe('Okinawa');
  });

  it('uses d3-safe winding: every prefecture is smaller than a hemisphere', () => {
    for (const entry of japanFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every prefecture inside the fitted viewport without invalid paths', () => {
    expect(JAPAN_MAP_FRAME).toEqual({ west: 122, south: 24, east: 146.5, north: 46 });
    const bundle = projectWorldGeometry(
      japanFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      JAPAN_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(47);
    expect(bundle.catalog).toHaveLength(47);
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
    expect(bundle.labelCandidates).toHaveLength(47);
  });
});
