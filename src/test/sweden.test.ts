import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { SWEDEN_MAP_FRAME, SWEDEN_REGION_COUNT } from '@/geo/sweden';
import {
  SWEDEN_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const swedenTopo = JSON.parse(
  readFileSync(resolve(base, 'sweden-counties-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const swedenFc = feature(
  swedenTopo,
  swedenTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Sweden base map', () => {
  it('contains all 21 counties as SE-* regions in Swedish alphabetical order', () => {
    expect(SWEDEN_REGION_COUNT).toBe(21);
    expect(swedenFc.features).toHaveLength(21);
    const ids = swedenFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual([
      'SE-K',
      'SE-W',
      'SE-I',
      'SE-X',
      'SE-N',
      'SE-Z',
      'SE-F',
      'SE-H',
      'SE-G',
      'SE-BD',
      'SE-M',
      'SE-AB',
      'SE-D',
      'SE-C',
      'SE-S',
      'SE-AC',
      'SE-Y',
      'SE-U',
      'SE-O',
      'SE-T',
      'SE-E',
    ]);
    expect(new Set(ids).size).toBe(21);
    expect(ids).not.toContain('SWE');
    for (const entry of swedenFc.features) {
      expect(entry.properties.parentIso3).toBe('SWE');
      expect(entry.properties.iso3).toMatch(/^SE-[A-Z]{1,2}$/);
    }
    const names = Object.fromEntries(
      swedenFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['SE-K']).toBe('Blekinge');
    expect(names['SE-I']).toBe('Gotland');
    expect(names['SE-BD']).toBe('Norrbotten');
    expect(names['SE-M']).toBe('Skåne');
    expect(names['SE-AB']).toBe('Stockholm');
    expect(names['SE-D']).toBe('Södermanland');
    expect(names['SE-AC']).toBe('Västerbotten');
    expect(names['SE-O']).toBe('Västra Götaland');
    expect(names['SE-T']).toBe('Örebro');
    expect(names['SE-E']).toBe('Östergötland');
    expect(names['SE-Z']).toBe('Jämtland');
  });

  it('uses d3-safe winding: every county is smaller than a hemisphere', () => {
    for (const entry of swedenFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every county inside the fitted viewport without invalid paths', () => {
    expect(SWEDEN_MAP_FRAME).toEqual({ west: 10.7, south: 55.0, east: 24.6, north: 69.4 });
    const bundle = projectWorldGeometry(
      swedenFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      SWEDEN_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(21);
    expect(bundle.catalog).toHaveLength(21);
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
    // The smallest counties (Stockholm, Blekinge, …) can be skipped by label placement,
    // but the large ones are always candidates.
    expect(bundle.labelCandidates.length).toBeGreaterThanOrEqual(15);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'SE-BD')).toBe(true);
    expect(bundle.labelCandidates.some((label) => label.iso3 === 'SE-O')).toBe(true);
  });
});
