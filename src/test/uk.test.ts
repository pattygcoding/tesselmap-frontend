import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { UK_MAP_FRAME, UK_REGION_COUNT, buildUkFeatureCollection } from '../geo/uk';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  UK_PROJECT_OPTIONS,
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

describe('UK base map', () => {
  it('builds the four constituent countries from the subdivision topology', () => {
    expect(UK_REGION_COUNT).toBe(4);
    const ukFc = buildUkFeatureCollection(subdivisionsFc);
    expect(ukFc).not.toBeNull();
    const ids = ukFc?.features.map((entry) => entry.properties.iso3) ?? [];
    expect(ids).toHaveLength(4);
    expect(ids).toEqual(expect.arrayContaining(['GB-ENG', 'GB-NIR', 'GB-SCT', 'GB-WLS']));
    expect(ids).not.toContain('GBR');
    expect(new Set(ids).size).toBe(4);
    for (const entry of ukFc?.features ?? []) {
      expect(entry.properties.parentIso3).toBe('GBR');
    }
  });

  it('returns null until the subdivision topology is loaded', () => {
    expect(buildUkFeatureCollection(null)).toBeNull();
  });

  it('projects every nation without invalid paths', () => {
    expect(UK_MAP_FRAME).toEqual({ west: -9, south: 49.5, east: 2, north: 61 });
    const ukFc = buildUkFeatureCollection(subdivisionsFc);
    expect(ukFc).not.toBeNull();
    if (!ukFc) return;
    const bundle = projectWorldGeometry(
      ukFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      UK_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(4);
    expect(bundle.catalog).toHaveLength(4);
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
    expect(bundle.labelCandidates).toHaveLength(4);
  });
});
