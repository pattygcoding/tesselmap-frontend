import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { BRAZIL_MAP_FRAME, BRAZIL_REGION_COUNT } from '../geo/brazil';
import {
  BRAZIL_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const brazilTopo = JSON.parse(
  readFileSync(resolve(base, 'brazil-states-50m-iso3166.json'), 'utf8'),
) as Topology<{ states: GeometryCollection<SubdivisionFeatureProperties> }>;

const brazilFc = feature(
  brazilTopo,
  brazilTopo.objects.states,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Brazil base map', () => {
  it('contains the 26 states and the Federal District as BR-* regions', () => {
    expect(BRAZIL_REGION_COUNT).toBe(27);
    expect(brazilFc.features).toHaveLength(27);
    const ids = brazilFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['BR-AC', 'BR-AM', 'BR-DF', 'BR-RJ', 'BR-SP', 'BR-RS']),
    );
    expect(new Set(ids).size).toBe(27);
    expect(ids).not.toContain('BRA');
    for (const entry of brazilFc.features) {
      expect(entry.properties.parentIso3).toBe('BRA');
    }
  });

  it('uses d3-safe winding: every state is smaller than a hemisphere', () => {
    for (const entry of brazilFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every state inside the fitted viewport without invalid paths', () => {
    expect(BRAZIL_MAP_FRAME).toEqual({ west: -74, south: -34, east: -34, north: 6 });
    const bundle = projectWorldGeometry(
      brazilFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      BRAZIL_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(27);
    expect(bundle.catalog).toHaveLength(27);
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
    expect(bundle.labelCandidates).toHaveLength(27);
  });
});
