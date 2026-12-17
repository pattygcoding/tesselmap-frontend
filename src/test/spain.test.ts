import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { SPAIN_MAP_FRAME, SPAIN_REGION_COUNT } from '@/geo/spain';
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  SPAIN_PROJECT_OPTIONS,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const spainTopo = JSON.parse(
  readFileSync(resolve(base, 'spain-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const spainFc = feature(
  spainTopo,
  spainTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Spain base map', () => {
  it('contains the 19 regions as ES-* regions', () => {
    expect(SPAIN_REGION_COUNT).toBe(19);
    expect(spainFc.features).toHaveLength(19);
    const ids = spainFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'ES-AN',
        'ES-CT',
        'ES-MD',
        'ES-PV',
        'ES-CN',
        'ES-CE',
        'ES-ML',
        'ES-VC',
      ]),
    );
    expect(new Set(ids).size).toBe(19);
    expect(ids).not.toContain('ESP');
    for (const entry of spainFc.features) {
      expect(entry.properties.parentIso3).toBe('ESP');
      expect(entry.properties.iso3).toMatch(/^ES-[A-Z]{2}$/);
    }
    const andalusia = spainFc.features.find((entry) => entry.properties.iso3 === 'ES-AN');
    expect(andalusia?.properties.name).toBe('Andalusia');
    const catalonia = spainFc.features.find((entry) => entry.properties.iso3 === 'ES-CT');
    expect(catalonia?.properties.name).toBe('Catalonia');
    const ceuta = spainFc.features.find((entry) => entry.properties.iso3 === 'ES-CE');
    expect(ceuta?.properties.name).toBe('Ceuta');
    const melilla = spainFc.features.find((entry) => entry.properties.iso3 === 'ES-ML');
    expect(melilla?.properties.name).toBe('Melilla');
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of spainFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(SPAIN_MAP_FRAME).toEqual({ west: -18.5, south: 27.5, east: 4.5, north: 44 });
    const bundle = projectWorldGeometry(
      spainFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      SPAIN_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(19);
    expect(bundle.catalog).toHaveLength(19);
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
    expect(bundle.labelCandidates).toHaveLength(19);
  });
});
