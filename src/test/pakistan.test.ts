import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { PAKISTAN_MAP_FRAME, PAKISTAN_REGION_COUNT } from '@/geo/pakistan';
import {
  PAKISTAN_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const pakistanTopo = JSON.parse(
  readFileSync(resolve(base, 'pakistan-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const pakistanFc = feature(
  pakistanTopo,
  pakistanTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Pakistan base map', () => {
  it('contains the 7 regions as PK-* regions, with FATA merged into KP', () => {
    expect(PAKISTAN_REGION_COUNT).toBe(7);
    expect(pakistanFc.features).toHaveLength(7);
    const ids = pakistanFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['PK-JK', 'PK-BA', 'PK-GB', 'PK-IS', 'PK-KP', 'PK-PB', 'PK-SD']),
    );
    expect(new Set(ids).size).toBe(7);
    expect(ids).not.toContain('PAK');
    // The former Federally Administered Tribal Areas are dissolved into Khyber Pakhtunkhwa.
    expect(ids).not.toContain('PK-TA');
    // Natural Earth's placeholder disputed polygon is not part of the map.
    expect(ids).not.toContain('-99-X06~');
    for (const entry of pakistanFc.features) {
      expect(entry.properties.parentIso3).toBe('PAK');
      expect(entry.properties.iso3).toMatch(/^PK-[A-Z]{2}$/);
    }
    const names = Object.fromEntries(
      pakistanFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['PK-JK']).toBe('Azad Kashmir');
    expect(names['PK-BA']).toBe('Balochistan');
    expect(names['PK-GB']).toBe('Gilgit-Baltistan');
    expect(names['PK-IS']).toBe('Islamabad Capital Territory');
    expect(names['PK-KP']).toBe('Khyber Pakhtunkhwa');
    expect(names['PK-PB']).toBe('Punjab');
    expect(names['PK-SD']).toBe('Sindh');
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of pakistanFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(PAKISTAN_MAP_FRAME).toEqual({ west: 60.4, south: 23.3, east: 77.5, north: 37.5 });
    const bundle = projectWorldGeometry(
      pakistanFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      PAKISTAN_PROJECT_OPTIONS,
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
