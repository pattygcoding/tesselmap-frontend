import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { US_CANADA_REGION_COUNT, buildUsCanadaFeatureCollection } from '../geo/usCanada';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  US_CANADA_PROJECT_OPTIONS,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const statesTopo = JSON.parse(
  readFileSync(resolve(base, 'us-states-10m-usps.json'), 'utf8'),
) as Topology<{ states: GeometryCollection<SubdivisionFeatureProperties> }>;

const subdivisionsTopo = JSON.parse(
  readFileSync(resolve(base, 'subdivisions-50m-iso3166.json'), 'utf8'),
) as Topology<{ subdivisions: GeometryCollection<SubdivisionFeatureProperties> }>;

const statesFc = feature(
  statesTopo,
  statesTopo.objects.states,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

const subdivisionsFc = feature(
  subdivisionsTopo,
  subdivisionsTopo.objects.subdivisions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('US + Canada base map', () => {
  it('combines the 50 states with Canada’s 13 provinces and territories', () => {
    expect(US_CANADA_REGION_COUNT).toBe(63);
    const combined = buildUsCanadaFeatureCollection(statesFc, subdivisionsFc);
    expect(combined).not.toBeNull();
    const ids = combined?.features.map((entry) => entry.properties.iso3) ?? [];
    expect(ids).toHaveLength(63);
    expect(ids).toContain('CA');
    expect(ids).toContain('TX');
    expect(ids).toContain('CA-ON');
    expect(ids).toContain('CA-NU');
    expect(ids).not.toContain('USA');
    expect(ids).not.toContain('CAN');
    expect(new Set(ids).size).toBe(63);
  });

  it('projects every state, province, and territory without invalid paths', () => {
    const combined = buildUsCanadaFeatureCollection(statesFc, subdivisionsFc);
    expect(combined).not.toBeNull();
    if (!combined) return;
    const bundle = projectWorldGeometry(
      combined,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      US_CANADA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(63);
    expect(bundle.catalog).toHaveLength(63);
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
    expect(bundle.labelCandidates).toHaveLength(63);
  });
});
