import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { ARGENTINA_MAP_FRAME, ARGENTINA_REGION_COUNT } from '../geo/argentina';
import {
  ARGENTINA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const argentinaTopo = JSON.parse(
  readFileSync(resolve(base, 'argentina-provinces-10m-iso3166.json'), 'utf8'),
) as Topology<{ provinces: GeometryCollection<SubdivisionFeatureProperties> }>;

const argentinaFc = feature(
  argentinaTopo,
  argentinaTopo.objects.provinces,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Argentina base map', () => {
  it('contains the 23 provinces and the Autonomous City as AR-* regions', () => {
    expect(ARGENTINA_REGION_COUNT).toBe(24);
    expect(argentinaFc.features).toHaveLength(24);
    const ids = argentinaFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['AR-A', 'AR-B', 'AR-C', 'AR-X', 'AR-V', 'AR-Z']),
    );
    expect(new Set(ids).size).toBe(24);
    expect(ids).not.toContain('ARG');
    for (const entry of argentinaFc.features) {
      expect(entry.properties.parentIso3).toBe('ARG');
    }
  });

  it('uses d3-safe winding: every province is smaller than a hemisphere', () => {
    for (const entry of argentinaFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every province inside the fitted viewport without invalid paths', () => {
    expect(ARGENTINA_MAP_FRAME).toEqual({ west: -74, south: -56, east: -53, north: -21 });
    const bundle = projectWorldGeometry(
      argentinaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      ARGENTINA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(24);
    expect(bundle.catalog).toHaveLength(24);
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
    expect(bundle.labelCandidates).toHaveLength(24);
  });
});
