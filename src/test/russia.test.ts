import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { RUSSIA_MAP_ROTATION, RUSSIA_REGION_COUNT } from '../geo/russia';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  RUSSIA_PROJECT_OPTIONS,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const russiaTopo = JSON.parse(
  readFileSync(resolve(base, 'russia-regions-50m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const russiaFc = feature(
  russiaTopo,
  russiaTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Russia base map', () => {
  it('contains the 83 internationally recognized federal subjects as RU-* regions', () => {
    expect(RUSSIA_REGION_COUNT).toBe(83);
    expect(russiaFc.features).toHaveLength(83);
    const ids = russiaFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['RU-MOW', 'RU-MOS', 'RU-SPE', 'RU-SVE', 'RU-TA', 'RU-SA']),
    );
    expect(new Set(ids).size).toBe(83);
    expect(ids).not.toContain('RUS');
    // Crimea and Sevastopol carry Ukrainian ISO codes and are excluded.
    expect(ids).not.toContain('UA-43');
    expect(ids).not.toContain('UA-40');
    for (const entry of russiaFc.features) {
      expect(entry.properties.parentIso3).toBe('RUS');
      expect(entry.properties.iso3.startsWith('RU-')).toBe(true);
    }
  });

  it('maps the Moscow city and Moscow Oblast codes to the right polygons', () => {
    // Natural Earth swaps these two codes; the build script swaps them back.
    const moscow = russiaFc.features.find((entry) => entry.properties.iso3 === 'RU-MOW');
    const moscowOblast = russiaFc.features.find((entry) => entry.properties.iso3 === 'RU-MOS');
    expect(moscow?.properties.name).toBe('Moscow');
    expect(moscowOblast?.properties.name).toBe('Moscow Oblast');
    expect(moscowOblast ? geoArea(moscowOblast) : 0).toBeGreaterThan(
      moscow ? geoArea(moscow) : 0,
    );
  });

  it('uses d3-safe winding: every federal subject is smaller than a hemisphere', () => {
    for (const entry of russiaFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('centers on 100°E so the antimeridian span projects inside the viewport', () => {
    expect(RUSSIA_MAP_ROTATION).toEqual([-100, 0]);
    expect(RUSSIA_PROJECT_OPTIONS.rotation).toEqual(RUSSIA_MAP_ROTATION);
    expect(RUSSIA_PROJECT_OPTIONS.fitFrame).toBeUndefined();

    const bundle = projectWorldGeometry(
      russiaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      RUSSIA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(83);
    expect(bundle.catalog).toHaveLength(83);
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
    expect(bundle.labelCandidates).toHaveLength(83);
  });
});
