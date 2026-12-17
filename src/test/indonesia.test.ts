import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { INDONESIA_MAP_FRAME, INDONESIA_REGION_COUNT } from '@/geo/indonesia';
import {
  INDONESIA_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const indonesiaTopo = JSON.parse(
  readFileSync(resolve(base, 'indonesia-provinces-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const indonesiaFc = feature(
  indonesiaTopo,
  indonesiaTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Indonesia base map', () => {
  it('contains the 33 provinces as ID-* regions', () => {
    expect(INDONESIA_REGION_COUNT).toBe(33);
    expect(indonesiaFc.features).toHaveLength(33);
    const ids = indonesiaFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'ID-AC',
        'ID-BA',
        'ID-JA',
        'ID-JB',
        'ID-JI',
        'ID-JK',
        'ID-KI',
        'ID-PA',
        'ID-PB',
        'ID-YO',
      ]),
    );
    expect(new Set(ids).size).toBe(33);
    expect(ids).not.toContain('IDN');
    // The boundary source predates North Kalimantan and the four 2022 Papua provinces.
    for (const missing of ['ID-KU', 'ID-PD', 'ID-PE', 'ID-PS', 'ID-PT']) {
      expect(ids).not.toContain(missing);
    }
    for (const entry of indonesiaFc.features) {
      expect(entry.properties.parentIso3).toBe('IDN');
      expect(entry.properties.iso3).toMatch(/^ID-[A-Z]{2}$/);
    }
    const jakarta = indonesiaFc.features.find((entry) => entry.properties.iso3 === 'ID-JK');
    expect(jakarta?.properties.name).toBe('Jakarta');
    const yogyakarta = indonesiaFc.features.find((entry) => entry.properties.iso3 === 'ID-YO');
    expect(yogyakarta?.properties.name).toBe('Yogyakarta');
    const bangka = indonesiaFc.features.find((entry) => entry.properties.iso3 === 'ID-BB');
    expect(bangka?.properties.name).toBe('Bangka Belitung Islands');
    const westJava = indonesiaFc.features.find((entry) => entry.properties.iso3 === 'ID-JB');
    expect(westJava?.properties.name).toBe('West Java');
    const eastKalimantan = indonesiaFc.features.find((entry) => entry.properties.iso3 === 'ID-KI');
    expect(eastKalimantan?.properties.name).toBe('East Kalimantan');
  });

  it('uses d3-safe winding: every province is smaller than a hemisphere', () => {
    for (const entry of indonesiaFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every province inside the fitted viewport without invalid paths', () => {
    expect(INDONESIA_MAP_FRAME).toEqual({ west: 94.5, south: -11.5, east: 141.5, north: 6.5 });
    const bundle = projectWorldGeometry(
      indonesiaFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      INDONESIA_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(33);
    expect(bundle.catalog).toHaveLength(33);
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
    expect(bundle.labelCandidates).toHaveLength(33);
  });
});
