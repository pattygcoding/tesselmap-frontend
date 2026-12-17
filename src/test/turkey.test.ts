import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { TURKEY_MAP_FRAME, TURKEY_REGION_COUNT } from '@/geo/turkey';
import {
  TURKEY_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const turkeyTopo = JSON.parse(
  readFileSync(resolve(base, 'turkey-provinces-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const turkeyFc = feature(
  turkeyTopo,
  turkeyTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Turkey base map', () => {
  it('contains all 81 provinces as TR-* regions', () => {
    expect(TURKEY_REGION_COUNT).toBe(81);
    expect(turkeyFc.features).toHaveLength(81);
    const ids = turkeyFc.features.map((entry) => entry.properties.iso3);
    expect(new Set(ids).size).toBe(81);
    expect(ids).not.toContain('TUR');
    for (let n = 1; n <= 81; n++) {
      const code = `TR-${String(n).padStart(2, '0')}`;
      expect(ids, code).toContain(code);
    }
    for (const entry of turkeyFc.features) {
      expect(entry.properties.parentIso3).toBe('TUR');
      expect(entry.properties.iso3).toMatch(/^TR-\d{2}$/);
    }
    const names = Object.fromEntries(
      turkeyFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['TR-01']).toBe('Adana');
    expect(names['TR-06']).toBe('Ankara');
    expect(names['TR-34']).toBe('İstanbul');
    expect(names['TR-35']).toBe('İzmir');
    expect(names['TR-30']).toBe('Hakkâri');
    expect(names['TR-46']).toBe('Kahramanmaraş');
    expect(names['TR-71']).toBe('Kırıkkale');
    expect(names['TR-81']).toBe('Düzce');
  });

  it('uses d3-safe winding: every province is smaller than a hemisphere', () => {
    for (const entry of turkeyFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every province inside the fitted viewport without invalid paths', () => {
    expect(TURKEY_MAP_FRAME).toEqual({ west: 25.3, south: 35.5, east: 45.2, north: 42.4 });
    const bundle = projectWorldGeometry(
      turkeyFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      TURKEY_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(81);
    expect(bundle.catalog).toHaveLength(81);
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
    // Small provinces (Yalova, Kilis, Düzce, …) are skipped by label placement, but the
    // large ones are always candidates.
    expect(bundle.labelCandidates.length).toBeGreaterThan(40);
    expect(bundle.labelCandidates.length).toBeLessThanOrEqual(81);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'TR-42')).toBe(true);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'TR-06')).toBe(true);
  });
});
