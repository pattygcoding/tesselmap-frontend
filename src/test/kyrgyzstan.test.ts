import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { KYRGYZSTAN_MAP_FRAME, KYRGYZSTAN_REGION_COUNT } from '@/geo/kyrgyzstan';
import {
  KYRGYZSTAN_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const kyrgyzstanTopo = JSON.parse(
  readFileSync(resolve(base, 'kyrgyzstan-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const kyrgyzstanFc = feature(
  kyrgyzstanTopo,
  kyrgyzstanTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Kyrgyzstan base map', () => {
  it('contains the 8 first-level divisions as KG-* regions', () => {
    expect(KYRGYZSTAN_REGION_COUNT).toBe(8);
    expect(kyrgyzstanFc.features).toHaveLength(8);
    const ids = kyrgyzstanFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining(['KG-B', 'KG-C', 'KG-GB', 'KG-J', 'KG-N', 'KG-O', 'KG-T', 'KG-Y']),
    );
    expect(new Set(ids).size).toBe(8);
    expect(ids).not.toContain('KGZ');
    for (const entry of kyrgyzstanFc.features) {
      expect(entry.properties.parentIso3).toBe('KGZ');
      expect(entry.properties.iso3).toMatch(/^KG-[A-Z]{1,2}$/);
    }
    const names = Object.fromEntries(
      kyrgyzstanFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['KG-B']).toBe('Batken');
    expect(names['KG-GB']).toBe('Bishkek');
    expect(names['KG-C']).toBe('Chuy');
    expect(names['KG-Y']).toBe('Issyk-Kul');
    expect(names['KG-J']).toBe('Jalal-Abad');
    expect(names['KG-N']).toBe('Naryn');
    expect(names['KG-O']).toBe('Osh');
    expect(names['KG-T']).toBe('Talas');
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of kyrgyzstanFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(KYRGYZSTAN_MAP_FRAME).toEqual({ west: 68.9, south: 38.8, east: 80.6, north: 43.6 });
    const bundle = projectWorldGeometry(
      kyrgyzstanFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      KYRGYZSTAN_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(8);
    expect(bundle.catalog).toHaveLength(8);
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
    // Bishkek is a tiny city polygon and is skipped by label placement; the 7 regions get labels.
    expect(bundle.labelCandidates.length).toBeGreaterThanOrEqual(6);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'KG-B')).toBe(true);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'KG-Y')).toBe(true);
  });
});
