import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { BANGLADESH_MAP_FRAME, BANGLADESH_REGION_COUNT } from '@/geo/bangladesh';
import {
  BANGLADESH_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const bangladeshTopo = JSON.parse(
  readFileSync(resolve(base, 'bangladesh-divisions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const bangladeshFc = feature(
  bangladeshTopo,
  bangladeshTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Bangladesh base map', () => {
  it('contains the 7 divisions as BD-* regions', () => {
    expect(BANGLADESH_REGION_COUNT).toBe(7);
    expect(bangladeshFc.features).toHaveLength(7);
    const ids = bangladeshFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['BD-A', 'BD-B', 'BD-C', 'BD-D', 'BD-E', 'BD-F', 'BD-G']),
    );
    expect(new Set(ids).size).toBe(7);
    expect(ids).not.toContain('BGD');
    // Mymensingh Division (created in 2015) is not in the boundary source.
    expect(ids).not.toContain('BD-H');
    for (const entry of bangladeshFc.features) {
      expect(entry.properties.parentIso3).toBe('BGD');
      expect(entry.properties.iso3).toMatch(/^BD-[A-Z]$/);
    }
    const names = Object.fromEntries(
      bangladeshFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['BD-A']).toBe('Barisal');
    expect(names['BD-B']).toBe('Chattogram');
    expect(names['BD-C']).toBe('Dhaka');
    expect(names['BD-D']).toBe('Khulna');
    expect(names['BD-E']).toBe('Rajshahi');
    expect(names['BD-F']).toBe('Rangpur');
    expect(names['BD-G']).toBe('Sylhet');
  });

  it('uses d3-safe winding: every division is smaller than a hemisphere', () => {
    for (const entry of bangladeshFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every division inside the fitted viewport without invalid paths', () => {
    expect(BANGLADESH_MAP_FRAME).toEqual({ west: 87.8, south: 20.5, east: 92.9, north: 26.9 });
    const bundle = projectWorldGeometry(
      bangladeshFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      BANGLADESH_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(7);
    expect(bundle.catalog).toHaveLength(7);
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
    expect(bundle.labelCandidates).toHaveLength(7);
  });
});
