import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { ITALY_MAP_FRAME, ITALY_REGION_COUNT } from '../geo/italy';
import {
  ITALY_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const italyTopo = JSON.parse(
  readFileSync(resolve(base, 'italy-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const italyFc = feature(
  italyTopo,
  italyTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Italy base map', () => {
  it('contains the 20 first-level regions as IT-* regions', () => {
    expect(ITALY_REGION_COUNT).toBe(20);
    expect(italyFc.features).toHaveLength(20);
    const ids = italyFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'IT-21',
        'IT-23',
        'IT-25',
        'IT-32',
        'IT-36',
        'IT-62',
        'IT-82',
        'IT-88',
      ]),
    );
    expect(new Set(ids).size).toBe(20);
    expect(ids).not.toContain('ITA');
    for (const entry of italyFc.features) {
      expect(entry.properties.parentIso3).toBe('ITA');
      expect(entry.properties.iso3.startsWith('IT-')).toBe(true);
    }
    const lombardy = italyFc.features.find((entry) => entry.properties.iso3 === 'IT-25');
    expect(lombardy?.properties.name).toBe('Lombardy');
    const aosta = italyFc.features.find((entry) => entry.properties.iso3 === 'IT-23');
    expect(aosta?.properties.name).toBe('Aosta Valley');
  });

  it('dissolves the provinces into one merged polygon per region', () => {
    // Every region is a MultiPolygon (islands or coastline parts), and the topology
    // shares borders between regions instead of duplicating each province edge.
    for (const entry of italyFc.features) {
      expect(entry.geometry.type).toBe('MultiPolygon');
    }
    expect(italyTopo.arcs.length).toBeLessThan(200);
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of italyFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(ITALY_MAP_FRAME).toEqual({ west: 6, south: 35, east: 19, north: 48 });
    const bundle = projectWorldGeometry(
      italyFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      ITALY_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(20);
    expect(bundle.catalog).toHaveLength(20);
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
    expect(bundle.labelCandidates).toHaveLength(20);
  });
});
