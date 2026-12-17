import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { NETHERLANDS_MAP_FRAME, NETHERLANDS_REGION_COUNT } from '@/geo/netherlands';
import {
  NETHERLANDS_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const netherlandsTopo = JSON.parse(
  readFileSync(resolve(base, 'netherlands-provinces-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const netherlandsFc = feature(
  netherlandsTopo,
  netherlandsTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Netherlands base map', () => {
  it('contains the 12 European provinces as NL-* regions', () => {
    expect(NETHERLANDS_REGION_COUNT).toBe(12);
    expect(netherlandsFc.features).toHaveLength(12);
    const ids = netherlandsFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual([
      'NL-DR',
      'NL-FL',
      'NL-FR',
      'NL-GE',
      'NL-GR',
      'NL-LI',
      'NL-NB',
      'NL-NH',
      'NL-OV',
      'NL-ZH',
      'NL-UT',
      'NL-ZE',
    ]);
    expect(new Set(ids).size).toBe(12);
    expect(ids).not.toContain('NLD');
    // The Caribbean special municipalities are outside the map.
    for (const caribbean of ['NL-BQ1', 'NL-BQ2', 'NL-BQ3', 'NL-SX']) {
      expect(ids, caribbean).not.toContain(caribbean);
    }
    for (const entry of netherlandsFc.features) {
      expect(entry.properties.parentIso3).toBe('NLD');
      expect(entry.properties.iso3).toMatch(/^NL-[A-Z]{2}$/);
    }
    const names = Object.fromEntries(
      netherlandsFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['NL-DR']).toBe('Drenthe');
    expect(names['NL-FL']).toBe('Flevoland');
    expect(names['NL-FR']).toBe('Friesland');
    expect(names['NL-GE']).toBe('Gelderland');
    expect(names['NL-GR']).toBe('Groningen');
    expect(names['NL-LI']).toBe('Limburg');
    expect(names['NL-NB']).toBe('North Brabant');
    expect(names['NL-NH']).toBe('North Holland');
    expect(names['NL-OV']).toBe('Overijssel');
    expect(names['NL-ZH']).toBe('South Holland');
    expect(names['NL-UT']).toBe('Utrecht');
    expect(names['NL-ZE']).toBe('Zeeland');
  });

  it('uses d3-safe winding: every province is smaller than a hemisphere', () => {
    for (const entry of netherlandsFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every province inside the fitted viewport without invalid paths', () => {
    expect(NETHERLANDS_MAP_FRAME).toEqual({ west: 3.0, south: 50.5, east: 7.6, north: 53.9 });
    const bundle = projectWorldGeometry(
      netherlandsFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      NETHERLANDS_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(12);
    expect(bundle.catalog).toHaveLength(12);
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
    // Flevoland is small enough to be skipped by label placement; the large provinces
    // are always candidates.
    expect(bundle.labelCandidates.length).toBeGreaterThanOrEqual(10);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'NL-GE')).toBe(true);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'NL-NB')).toBe(true);
  });
});
