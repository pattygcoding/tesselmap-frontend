import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import {
  TERRITORY_MAPS,
  countyMapForBaseMap,
  countyRegionCopy,
  countyRegionKind,
  isTerritoryBaseMap,
} from '../geo/usCounties';
import {
  projectTerritoryMapGeometry,
  type TerritoryFeatureProperties,
} from '../geo/useWorldGeometry';
import { createDefaultMapDocument } from '../features/editor/store/mapDefaults';
import { parseMapFileJson, serializeMapDocument, MapFileError } from '../lib/mapFile';

const topoPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/topo/us-territories-subdivisions.json',
);

const topo = JSON.parse(readFileSync(topoPath, 'utf8')) as Topology<{
  subdivisions: GeometryCollection<TerritoryFeatureProperties>;
}>;

const fc = feature(topo, topo.objects.subdivisions) as unknown as FeatureCollection<
  Geometry,
  TerritoryFeatureProperties
>;

function featuresFor(territoryCode: string): Feature<Geometry, TerritoryFeatureProperties>[] {
  return fc.features.filter((entry) => entry.properties.stateCode === territoryCode);
}

const EXPECTED_COUNTS = { PR: 78, GU: 19, AS: 16, VI: 3, MP: 4 } as const;
const TOTAL_SUBDIVISIONS = 120;

describe('US territory maps', () => {
  it('exposes the five inhabited territories with their subdivision counts', () => {
    expect(TERRITORY_MAPS.map((map) => map.stateCode)).toEqual([
      'PR',
      'GU',
      'AS',
      'VI',
      'MP',
    ]);
    expect(TERRITORY_MAPS.map((map) => map.countyCount)).toEqual([78, 19, 16, 3, 4]);
    expect(TERRITORY_MAPS.reduce((total, map) => total + map.countyCount, 0)).toBe(
      TOTAL_SUBDIVISIONS,
    );
    expect(countyRegionKind('us_territories_pr')).toBe('municipio');
    expect(countyRegionKind('us_territories_gu')).toBe('municipality');
    expect(countyRegionKind('us_territories_as')).toBe('county');
    expect(countyRegionKind('us_territories_vi')).toBe('island');
    expect(countyRegionKind('us_territories_mp')).toBe('municipality');
    expect(isTerritoryBaseMap('us_territories_pr')).toBe(true);
    expect(isTerritoryBaseMap('us_counties_ga')).toBe(false);
    expect(countyMapForBaseMap('us_territories_vi')?.nameKey).toBe('maps.territories.viName');
    expect(countyRegionCopy('us_territories_pr').countKey).toBe(
      'maps.counties.municipioCount',
    );
  });

  it('ships a topology with the correct subdivisions per territory', () => {
    expect(fc.features).toHaveLength(TOTAL_SUBDIVISIONS);
    for (const [code, count] of Object.entries(EXPECTED_COUNTS)) {
      expect(featuresFor(code), code).toHaveLength(count);
    }
    expect(new Set(fc.features.map((entry) => entry.id)).size).toBe(TOTAL_SUBDIVISIONS);
    for (const entry of fc.features) {
      expect(String(entry.id)).toMatch(/^(PR|GU|AS|VI|MP)\d{3}$/);
      expect(entry.properties.iso3).toBe(String(entry.id));
      expect(entry.properties.name.length).toBeGreaterThan(0);
    }
    const names = fc.features.map((entry) => entry.properties.name);
    expect(names).toContain('Adjuntas Municipio');
    expect(names).toContain('Piti Municipality');
    expect(names).toContain("Ma'oputasi County");
    expect(names).toContain('St. Croix Island');
    expect(names).toContain('Saipan Municipality');
  });

  it('uses d3-safe winding: every subdivision is smaller than a hemisphere', () => {
    for (const entry of fc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every territory without empty or invalid paths', () => {
    for (const territory of TERRITORY_MAPS) {
      const geometry = projectTerritoryMapGeometry({
        type: 'FeatureCollection',
        features: featuresFor(territory.stateCode),
      });
      expect(geometry.countries).toHaveLength(territory.countyCount);
      for (const region of geometry.countries) {
        expect(region.d.length).toBeGreaterThan(0);
        expect(region.d).not.toContain('NaN');
      }
    }
  });

  it('creates territory-aware defaults with a regional Mercator projection', () => {
    const cases = [
      ['us_territories_pr', 'Untitled Puerto Rico Municipios Map', 'Click any municipio to color it'],
      ['us_territories_gu', 'Untitled Guam Municipalities Map', 'Click any municipality to color it'],
      ['us_territories_as', 'Untitled American Samoa Counties Map', 'Click any county to color it'],
      ['us_territories_vi', 'Untitled U.S. Virgin Islands Map', 'Click any island to color it'],
      [
        'us_territories_mp',
        'Untitled Northern Mariana Islands Municipalities Map',
        'Click any municipality to color it',
      ],
    ] as const;
    for (const [baseMap, title, subtitle] of cases) {
      const doc = createDefaultMapDocument(baseMap);
      expect(doc.title).toBe(title);
      expect(doc.subtitle).toBe(subtitle);
      expect(doc.projection).toBe('mercator');
      expect(doc.display.showCountryNames).toBe(true);
    }
  });

  it('round-trips territory documents and rejects other map types', () => {
    const doc = createDefaultMapDocument('us_territories_pr');
    doc.regions.PR001 = { categoryId: doc.legend[0].id, note: 'Adjuntas' };
    const file = serializeMapDocument(doc);
    expect(file.m).toBe('us_territories_pr');
    expect(file.r).toEqual({ PR001: [0, 'Adjuntas'] });

    const parsed = parseMapFileJson(JSON.stringify(file), 'us_territories_pr');
    expect(parsed.baseMap).toBe('us_territories_pr');
    expect(parsed.projection).toBe('mercator');
    expect(parsed.regions.PR001?.note).toBe('Adjuntas');

    expect(() => parseMapFileJson(JSON.stringify(file), 'us_territories_gu')).toThrow(
      MapFileError,
    );
  });
});
