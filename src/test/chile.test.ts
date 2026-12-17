import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { CHILE_MAP_FRAME, CHILE_REGION_COUNT } from '@/geo/chile';
import {
  CHILE_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const chileTopo = JSON.parse(
  readFileSync(resolve(base, 'chile-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const chileFc = feature(
  chileTopo,
  chileTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('Chile base map', () => {
  it('contains the 16 regions as CL-* regions', () => {
    expect(CHILE_REGION_COUNT).toBe(16);
    expect(chileFc.features).toHaveLength(16);
    const ids = chileFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'CL-AN',
        'CL-AP',
        'CL-AI',
        'CL-BI',
        'CL-RM',
        'CL-NB',
        'CL-VS',
      ]),
    );
    expect(new Set(ids).size).toBe(16);
    expect(ids).not.toContain('CHL');
    for (const entry of chileFc.features) {
      expect(entry.properties.parentIso3).toBe('CHL');
      expect(entry.properties.iso3).toMatch(/^CL-[A-Z]{2}$/);
    }
    const biobio = chileFc.features.find((entry) => entry.properties.iso3 === 'CL-BI');
    expect(biobio?.properties.name).toBe('Biobío');
    const nuble = chileFc.features.find((entry) => entry.properties.iso3 === 'CL-NB');
    expect(nuble?.properties.name).toBe('Ñuble');
    const santiago = chileFc.features.find((entry) => entry.properties.iso3 === 'CL-RM');
    expect(santiago?.properties.name).toBe('Metropolitana de Santiago');
    const oHiggins = chileFc.features.find((entry) => entry.properties.iso3 === 'CL-LI');
    expect(oHiggins?.properties.name).toBe("O'Higgins");
    const valparaiso = chileFc.features.find((entry) => entry.properties.iso3 === 'CL-VS');
    expect(valparaiso?.properties.name).toBe('Valparaíso');
    const arica = chileFc.features.find((entry) => entry.properties.iso3 === 'CL-AP');
    expect(arica?.properties.name).toBe('Arica y Parinacota');
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of chileFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(CHILE_MAP_FRAME).toEqual({ west: -76, south: -56.5, east: -66, north: -17 });
    const bundle = projectWorldGeometry(
      chileFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      CHILE_PROJECT_OPTIONS,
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
    expect(bundle.labelCandidates).toHaveLength(16);
  });
});
