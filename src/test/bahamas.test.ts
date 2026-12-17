import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { BAHAMAS_MAP_FRAME, BAHAMAS_REGION_COUNT } from '@/geo/bahamas';
import {
  BAHAMAS_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const bahamasTopo = JSON.parse(
  readFileSync(resolve(base, 'bahamas-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const bahamasFc = feature(
  bahamasTopo,
  bahamasTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Bahamas base map', () => {
  it('contains the 30 districts as BS-* regions', () => {
    expect(BAHAMAS_REGION_COUNT).toBe(30);
    expect(bahamasFc.features).toHaveLength(30);
    const ids = bahamasFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['BS-AK', 'BS-CK', 'BS-FP', 'BS-NP', 'BS-SW', 'BS-WG']),
    );
    expect(new Set(ids).size).toBe(30);
    expect(ids).not.toContain('BHS');
    // Natural Earth's placeholder code for New Providence is mapped to the official BS-NP.
    expect(ids).not.toContain('BS-X01~');
    for (const entry of bahamasFc.features) {
      expect(entry.properties.parentIso3).toBe('BHS');
      expect(entry.properties.iso3).toMatch(/^BS-[A-Z]{2}$/);
    }
    const newProvidence = bahamasFc.features.find((entry) => entry.properties.iso3 === 'BS-NP');
    expect(newProvidence?.properties.name).toBe('New Providence');
    const freeport = bahamasFc.features.find((entry) => entry.properties.iso3 === 'BS-FP');
    expect(freeport?.properties.name).toBe('City of Freeport');
    const crooked = bahamasFc.features.find((entry) => entry.properties.iso3 === 'BS-CK');
    expect(crooked?.properties.name).toBe('Crooked Island and Long Cay');
    const moores = bahamasFc.features.find((entry) => entry.properties.iso3 === 'BS-MI');
    expect(moores?.properties.name).toBe("Moore's Island");
  });

  it('uses d3-safe winding: every district is smaller than a hemisphere', () => {
    for (const entry of bahamasFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every district inside the fitted viewport without invalid paths', () => {
    expect(BAHAMAS_MAP_FRAME).toEqual({ west: -80, south: 20.5, east: -72.5, north: 27.2 });
    const bundle = projectWorldGeometry(
      bahamasFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      BAHAMAS_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(30);
    expect(bundle.catalog).toHaveLength(30);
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
    expect(bundle.labelCandidates).toHaveLength(30);
  });
});
