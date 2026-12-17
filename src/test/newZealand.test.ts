import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { NEW_ZEALAND_MAP_FRAME, NEW_ZEALAND_REGION_COUNT } from '@/geo/newZealand';
import {
  NEW_ZEALAND_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const newZealandTopo = JSON.parse(
  readFileSync(resolve(base, 'new-zealand-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const newZealandFc = feature(
  newZealandTopo,
  newZealandTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('New Zealand base map', () => {
  it('contains the 16 North/South Island regions as NZ-* regions', () => {
    expect(NEW_ZEALAND_REGION_COUNT).toBe(16);
    expect(newZealandFc.features).toHaveLength(16);
    const ids = newZealandFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual([
      'NZ-AUK',
      'NZ-BOP',
      'NZ-CAN',
      'NZ-GIS',
      'NZ-HKB',
      'NZ-MWT',
      'NZ-MBH',
      'NZ-NSN',
      'NZ-NTL',
      'NZ-OTA',
      'NZ-STL',
      'NZ-TKI',
      'NZ-TAS',
      'NZ-WKO',
      'NZ-WGN',
      'NZ-WTC',
    ]);
    expect(new Set(ids).size).toBe(16);
    expect(ids).not.toContain('NZL');
    // The Chatham Islands Territory and the outlying island placeholders are outside the map.
    for (const excluded of [
      'NZ-CIT',
      'NZ-X01~',
      'NZ-X03~',
      'NZ-X04~',
      'NZ-X05~',
      'NZ-X06~',
      'NZ-X07~',
      'TK-X01~',
    ]) {
      expect(ids, excluded).not.toContain(excluded);
    }
    for (const entry of newZealandFc.features) {
      expect(entry.properties.parentIso3).toBe('NZL');
      expect(entry.properties.iso3).toMatch(/^NZ-[A-Z]{3}$/);
    }
    const names = Object.fromEntries(
      newZealandFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['NZ-AUK']).toBe('Auckland');
    expect(names['NZ-BOP']).toBe('Bay of Plenty');
    expect(names['NZ-CAN']).toBe('Canterbury');
    expect(names['NZ-GIS']).toBe('Gisborne');
    expect(names['NZ-HKB']).toBe("Hawke's Bay");
    expect(names['NZ-MWT']).toBe('Manawatū-Whanganui');
    expect(names['NZ-MBH']).toBe('Marlborough');
    expect(names['NZ-NSN']).toBe('Nelson');
    expect(names['NZ-NTL']).toBe('Northland');
    expect(names['NZ-OTA']).toBe('Otago');
    expect(names['NZ-STL']).toBe('Southland');
    expect(names['NZ-TKI']).toBe('Taranaki');
    expect(names['NZ-TAS']).toBe('Tasman');
    expect(names['NZ-WKO']).toBe('Waikato');
    expect(names['NZ-WGN']).toBe('Wellington');
    expect(names['NZ-WTC']).toBe('West Coast');
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of newZealandFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(NEW_ZEALAND_MAP_FRAME).toEqual({ west: 166.0, south: -47.8, east: 179.0, north: -34.0 });
    const bundle = projectWorldGeometry(
      newZealandFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      NEW_ZEALAND_PROJECT_OPTIONS,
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
    // The small city-sized regions (Nelson, Gisborne) can be skipped by label placement,
    // but the large regions are always candidates.
    expect(bundle.labelCandidates.length).toBeGreaterThanOrEqual(12);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'NZ-CAN')).toBe(true);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'NZ-OTA')).toBe(true);
  });
});
