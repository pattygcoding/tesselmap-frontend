import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { FRANCE_MAP_FRAME, FRANCE_REGION_COUNT } from '@/geo/france';
import {
  FRANCE_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type SubdivisionFeatureProperties,
} from '@/geo/useWorldGeometry';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/topo');

const franceTopo = JSON.parse(
  readFileSync(resolve(base, 'france-regions-10m-iso3166.json'), 'utf8'),
) as Topology<{ regions: GeometryCollection<SubdivisionFeatureProperties> }>;

const franceFc = feature(
  franceTopo,
  franceTopo.objects.regions,
) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;

describe('France base map', () => {
  it('contains the 13 metropolitan regions as FR-* regions', () => {
    expect(FRANCE_REGION_COUNT).toBe(13);
    expect(franceFc.features).toHaveLength(13);
    const ids = franceFc.features.map((entry) => entry.properties.iso3);
    expect(ids).toEqual(
      expect.arrayContaining([
        'FR-ARA',
        'FR-BRE',
        'FR-COR',
        'FR-IDF',
        'FR-NAQ',
        'FR-OCC',
        'FR-PAC',
      ]),
    );
    expect(new Set(ids).size).toBe(13);
    expect(ids).not.toContain('FRA');
    // The five overseas regions are excluded; they belong to the world and regional maps.
    for (const overseas of ['FR-GP', 'FR-MQ', 'FR-GF', 'FR-RE', 'FR-YT']) {
      expect(ids, overseas).not.toContain(overseas);
    }
    for (const entry of franceFc.features) {
      expect(entry.properties.parentIso3).toBe('FRA');
      expect(entry.properties.iso3).toMatch(/^FR-[A-Z]{3}$/);
    }
    const brittany = franceFc.features.find((entry) => entry.properties.iso3 === 'FR-BRE');
    expect(brittany?.properties.name).toBe('Brittany');
    const corsica = franceFc.features.find((entry) => entry.properties.iso3 === 'FR-COR');
    expect(corsica?.properties.name).toBe('Corsica');
    const ileDeFrance = franceFc.features.find((entry) => entry.properties.iso3 === 'FR-IDF');
    expect(ileDeFrance?.properties.name).toBe('Île-de-France');
    const paca = franceFc.features.find((entry) => entry.properties.iso3 === 'FR-PAC');
    expect(paca?.properties.name).toBe("Provence-Alpes-Côte d'Azur");
  });

  it('uses d3-safe winding: every region is smaller than a hemisphere', () => {
    for (const entry of franceFc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every region inside the fitted viewport without invalid paths', () => {
    expect(FRANCE_MAP_FRAME).toEqual({ west: -5.5, south: 41, east: 9.8, north: 51.5 });
    const bundle = projectWorldGeometry(
      franceFc,
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      FRANCE_PROJECT_OPTIONS,
    );

    expect(bundle.countries).toHaveLength(13);
    expect(bundle.catalog).toHaveLength(13);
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
    expect(bundle.labelCandidates).toHaveLength(13);
  });
});
