import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { UKRAINE_MAP_FRAME, UKRAINE_REGION_COUNT } from '@/geo/ukraine';
import {
  UKRAINE_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const ukraineTopo = JSON.parse(
  readFileSync(resolve(base, 'ukraine-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const ukraineFc = feature(
  ukraineTopo,
  ukraineTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Ukraine base map', () => {
  it('contains the 27 regions as UA-* regions, including Crimea and Sevastopol', () => {
    expect(UKRAINE_REGION_COUNT).toBe(27);
    expect(ukraineFc.features).toHaveLength(27);
    const ids = ukraineFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'UA-05',
        'UA-07',
        'UA-09',
        'UA-12',
        'UA-14',
        'UA-18',
        'UA-21',
        'UA-23',
        'UA-26',
        'UA-30',
        'UA-32',
        'UA-35',
        'UA-40',
        'UA-43',
        'UA-46',
        'UA-48',
        'UA-51',
        'UA-53',
        'UA-56',
        'UA-59',
        'UA-61',
        'UA-63',
        'UA-65',
        'UA-68',
        'UA-71',
        'UA-74',
        'UA-77',
      ]),
    );
    expect(new Set(ids).size).toBe(27);
    expect(ids).not.toContain('UKR');
    for (const entry of ukraineFc.features) {
      expect(entry.properties.parentIso3).toBe('UKR');
      expect(entry.properties.iso3).toMatch(/^UA-\d{2}$/);
    }
    const names = Object.fromEntries(
      ukraineFc.features.map((entry) => [entry.properties.iso3, entry.properties.name]),
    );
    expect(names['UA-30']).toBe('Kyiv');
    expect(names['UA-32']).toBe('Kyiv Oblast');
    expect(names['UA-43']).toBe('Crimea');
    expect(names['UA-40']).toBe('Sevastopol');
    expect(names['UA-51']).toBe('Odesa');
    expect(names['UA-21']).toBe('Zakarpattia');
    expect(names['UA-09']).toBe('Luhansk');
    expect(names['UA-63']).toBe('Kharkiv');
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of ukraineFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(UKRAINE_MAP_FRAME).toEqual({ west: 21.7, south: 44.0, east: 40.6, north: 52.7 });
    const bundle = projectWorldGeometry(
      ukraineFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      UKRAINE_PROJECT_OPTIONS,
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
