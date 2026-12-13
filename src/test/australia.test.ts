import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  AUSTRALIA_MAP_FRAME,
  AUSTRALIA_REGION_COUNT,
  buildAustraliaFeatureCollection,
} from '../geo/australia';
import {
  AUSTRALIA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const subdivisionsTopo = JSON.parse(
  readFileSync(resolve(base, 'subdivisions-50m-iso3166.json'), 'utf8'),
) as Topology<{ subdivisions: GeometryCollection<SubdivisionFeatureProperties> }>;

const subdivisionsFc = feature(
  subdivisionsTopo,
  subdivisionsTopo.objects.subdivisions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Australia base map', () => {
  it('builds the 6 states and 2 territories from the subdivision topology', () => {
    expect(AUSTRALIA_REGION_COUNT).toBe(8);
    const australiaFc = buildAustraliaFeatureCollection(subdivisionsFc);
    expect(australiaFc).not.toBeNull();
    const ids = australiaFc?.features.map((entry) => entry.properties.iso3) ?? [];
    expect(ids).toHaveLength(8);
    expect(ids).toEqual(
      expect.arrayContaining([
        'AU-ACT',
        'AU-NSW',
        'AU-NT',
        'AU-QLD',
        'AU-SA',
        'AU-TAS',
        'AU-VIC',
        'AU-WA',
      ]),
    );
    expect(ids).not.toContain('AUS');
    expect(new Set(ids).size).toBe(8);
    for (const entry of australiaFc?.features ?? []) {
      expect(entry.properties.parentIso3).toBe('AUS');
    }
  });

  it('returns null until the subdivision topology is loaded', () => {
    expect(buildAustraliaFeatureCollection(null)).toBeNull();
  });

  it('projects every state and territory without invalid paths', () => {
    expect(AUSTRALIA_MAP_FRAME).toEqual({ west: 112, south: -44, east: 154, north: -10 });
    const australiaFc = buildAustraliaFeatureCollection(subdivisionsFc);
    expect(australiaFc).not.toBeNull();
    if (!australiaFc) return;
    const bundle = projectWorldGeometry(
      australiaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      AUSTRALIA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(8);
    expect(bundle.catalog).toHaveLength(8);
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
    expect(bundle.labelCandidates).toHaveLength(8);
  });
});
