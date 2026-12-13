import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea, geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { SOUTH_AFRICA_MAP_FRAME, SOUTH_AFRICA_REGION_COUNT } from '../geo/southAfrica';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  SOUTH_AFRICA_PROJECT_OPTIONS,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const saTopo = JSON.parse(
  readFileSync(resolve(base, 'south-africa-provinces-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const saFc = feature(
  saTopo,
  saTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('South Africa base map', () => {
  it('contains the 9 provinces with current ISO codes', () => {
    expect(SOUTH_AFRICA_REGION_COUNT).toBe(9);
    expect(saFc.features).toHaveLength(9);
    const ids = saFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['ZA-EC', 'ZA-FS', 'ZA-GP', 'ZA-KZN', 'ZA-NC', 'ZA-WC']),
    );
    expect(new Set(ids).size).toBe(9);
    // Natural Earth's retired codes must not leak into the map.
    expect(ids).not.toContain('ZA-NL');
    expect(ids).not.toContain('ZA-GT');
    expect(ids).not.toContain('ZAF');
    for (const entry of saFc.features) {
      expect(entry.properties.parentIso3).toBe('ZAF');
      expect(entry.properties.iso3.startsWith('ZA-')).toBe(true);
    }
    const gauteng = saFc.features.find((entry) => entry.properties.iso3 === 'ZA-GP');
    expect(gauteng?.properties.name).toBe('Gauteng');
    const kzn = saFc.features.find((entry) => entry.properties.iso3 === 'ZA-KZN');
    expect(kzn?.properties.name).toBe('KwaZulu-Natal');
  });

  it('leaves the Lesotho enclave unpainted and covers the provinces themselves', () => {
    // Lesotho's border meets Free State, Eastern Cape, and KwaZulu-Natal, so it is a gap
    // shared by three provinces rather than a closed hole in one polygon.
    const maseru: [number, number] = [27.48, -29.31];
    expect(saFc.features.filter((entry) => geoContains(entry, maseru))).toHaveLength(0);
    const bloemfontein: [number, number] = [26.2, -29.12];
    expect(saFc.features.filter((entry) => geoContains(entry, bloemfontein))).toHaveLength(1);
    expect(
      saFc.features.find((entry) => geoContains(entry, bloemfontein))?.properties.iso3,
    ).toBe('ZA-FS');
  });

  it('uses d3-safe winding: every province is smaller than a hemisphere', () => {
    for (const entry of saFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every province inside the fitted viewport without invalid paths', () => {
    expect(SOUTH_AFRICA_MAP_FRAME).toEqual({ west: 16, south: -35.5, east: 33.5, north: -21.5 });
    const bundle = projectWorldGeometry(
      saFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      SOUTH_AFRICA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(9);
    expect(bundle.catalog).toHaveLength(9);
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
    expect(bundle.labelCandidates).toHaveLength(9);
  });
});
