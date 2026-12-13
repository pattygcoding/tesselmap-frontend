import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { INDIA_MAP_FRAME, INDIA_REGION_COUNT } from '../geo/india';
import {
  INDIA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const indiaTopo = JSON.parse(
  readFileSync(resolve(base, 'india-states-50m-iso3166.json'), 'utf8'),
) as Topology<{ states: GeometryCollection<SubdivisionFeatureProperties> }>;

const indiaFc = feature(
  indiaTopo,
  indiaTopo.objects.states,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('India base map', () => {
  it('contains the 28 states and 8 union territories as IN-* regions', () => {
    expect(INDIA_REGION_COUNT).toBe(36);
    expect(indiaFc.features).toHaveLength(36);
    const ids = indiaFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['IN-AN', 'IN-DL', 'IN-LA', 'IN-MH', 'IN-OD', 'IN-TG']),
    );
    expect(new Set(ids).size).toBe(36);
    expect(ids).not.toContain('IND');
    // Odisha uses the current ISO code, not Natural Earth's retired IN-OR.
    expect(ids).not.toContain('IN-OR');
    for (const entry of indiaFc.features) {
      expect(entry.properties.parentIso3).toBe('IND');
    }
    const odisha = indiaFc.features.find((entry) => entry.properties.iso3 === 'IN-OD');
    expect(odisha?.properties.name).toBe('Odisha');
  });

  it('uses d3-safe winding: every state is smaller than a hemisphere', () => {
    for (const entry of indiaFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every state inside the fitted viewport without invalid paths', () => {
    expect(INDIA_MAP_FRAME).toEqual({ west: 67, south: 6, east: 98, north: 36 });
    const bundle = projectWorldGeometry(
      indiaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      INDIA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(36);
    expect(bundle.catalog).toHaveLength(36);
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
    expect(bundle.labelCandidates).toHaveLength(36);
  });
});
