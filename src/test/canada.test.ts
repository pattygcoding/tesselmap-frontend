import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { CANADA_MAP_FRAME, CANADA_REGION_COUNT, buildCanadaFeatureCollection } from '../geo/canada';
import {
  CANADA_PROJECT_OPTIONS,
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

describe('Canada base map', () => {
  it('builds the 10 provinces and 3 territories from the subdivision topology', () => {
    expect(CANADA_REGION_COUNT).toBe(13);
    const canadaFc = buildCanadaFeatureCollection(subdivisionsFc);
    expect(canadaFc).not.toBeNull();
    const ids = canadaFc?.features.map((entry) => entry.properties.iso3) ?? [];
    expect(ids).toHaveLength(13);
    expect(ids).toEqual(
      expect.arrayContaining(['CA-ON', 'CA-QC', 'CA-BC', 'CA-AB', 'CA-NU', 'CA-YT']),
    );
    expect(ids).not.toContain('CAN');
    expect(new Set(ids).size).toBe(13);
    for (const entry of canadaFc?.features ?? []) {
      expect(entry.properties.parentIso3).toBe('CAN');
    }
  });

  it('returns null until the subdivision topology is loaded', () => {
    expect(buildCanadaFeatureCollection(null)).toBeNull();
  });

  it('projects every province and territory without invalid paths', () => {
    expect(CANADA_MAP_FRAME).toEqual({ west: -141, south: 41, east: -52, north: 84 });
    const canadaFc = buildCanadaFeatureCollection(subdivisionsFc);
    expect(canadaFc).not.toBeNull();
    if (!canadaFc) return;
    const bundle = projectWorldGeometry(
      canadaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      CANADA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(13);
    expect(bundle.catalog).toHaveLength(13);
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
    expect(bundle.labelCandidates).toHaveLength(13);
  });
});
