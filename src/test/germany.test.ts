import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { GERMANY_MAP_FRAME, GERMANY_REGION_COUNT } from '@/geo/germany';
import {
  GERMANY_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const germanyTopo = JSON.parse(
  readFileSync(resolve(base, 'germany-states-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const germanyFc = feature(
  germanyTopo,
  germanyTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Germany base map', () => {
  it('contains the 16 states as DE-* regions', () => {
    expect(GERMANY_REGION_COUNT).toBe(16);
    expect(germanyFc.features).toHaveLength(16);
    const ids = germanyFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'DE-BW',
        'DE-BY',
        'DE-BE',
        'DE-BB',
        'DE-HB',
        'DE-HH',
        'DE-HE',
        'DE-NI',
        'DE-MV',
        'DE-NW',
        'DE-RP',
        'DE-SL',
        'DE-SN',
        'DE-ST',
        'DE-SH',
        'DE-TH',
      ]),
    );
    expect(new Set(ids).size).toBe(16);
    expect(ids).not.toContain('DEU');
    for (const entry of germanyFc.features) {
      expect(entry.properties.parentIso3).toBe('DEU');
      expect(entry.properties.iso3).toMatch(/^DE-[A-Z]{2}$/);
    }
    const names = Object.fromEntries(
      germanyFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['DE-BW']).toBe('Baden-Württemberg');
    expect(names['DE-BY']).toBe('Bavaria');
    expect(names['DE-HE']).toBe('Hesse');
    expect(names['DE-NI']).toBe('Lower Saxony');
    expect(names['DE-MV']).toBe('Mecklenburg-Western Pomerania');
    expect(names['DE-NW']).toBe('North Rhine-Westphalia');
    expect(names['DE-RP']).toBe('Rhineland-Palatinate');
    expect(names['DE-TH']).toBe('Thuringia');
  });

  it('uses d3-safe winding: every state is smaller than a hemisphere', () => {
    for (const entry of germanyFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every state inside the fitted viewport without invalid paths', () => {
    expect(GERMANY_MAP_FRAME).toEqual({ west: 5.4, south: 47.0, east: 15.5, north: 55.4 });
    const bundle = projectWorldGeometry(
      germanyFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      GERMANY_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(16);
    expect(bundle.catalog).toHaveLength(16);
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
    expect(bundle.labelCandidates).toHaveLength(16);
  });
});
