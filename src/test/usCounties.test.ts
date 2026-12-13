import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import {
  COUNTY_MAPS,
  US_COUNTY_TOTAL,
  countyMapForBaseMap,
  countyRegionCopy,
  countyRegionCount,
  countyStateName,
  isCountyBaseMap,
  isLocalBaseMapId,
} from '../geo/usCounties';
import {
  projectCountyMapGeometry,
  type CountyFeatureProperties,
} from '../geo/useWorldGeometry';
import { createDefaultMapDocument } from '../features/editor/store/mapDefaults';
import { parseMapFileJson, serializeMapDocument, MapFileError } from '../lib/mapFile';

const topoPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/topo/us-counties-10m-fips.json',
);

const topo = JSON.parse(readFileSync(topoPath, 'utf8')) as Topology<{
  counties: GeometryCollection<CountyFeatureProperties>;
}>;

const fc = feature(topo, topo.objects.counties) as unknown as FeatureCollection<
  Geometry,
  CountyFeatureProperties
>;

function featuresFor(stateCode: string): Feature<Geometry, CountyFeatureProperties>[] {
  return fc.features.filter((entry) => entry.properties.stateCode === stateCode);
}

const TOTAL_COUNTY_COUNT = 3140;

/** Two-digit state FIPS prefix for every supported county map. */
const FIPS_PREFIX_BY_STATE: Readonly<Record<string, string>> = {
  AK: '02',
  AL: '01',
  AZ: '04',
  AR: '05',
  CA: '06',
  CO: '08',
  CT: '09',
  DE: '10',
  FL: '12',
  GA: '13',
  HI: '15',
  ID: '16',
  IL: '17',
  IN: '18',
  IA: '19',
  KS: '20',
  KY: '21',
  LA: '22',
  ME: '23',
  MD: '24',
  MA: '25',
  MI: '26',
  MN: '27',
  MS: '28',
  MO: '29',
  MT: '30',
  NE: '31',
  NV: '32',
  NH: '33',
  NJ: '34',
  NM: '35',
  NY: '36',
  NC: '37',
  ND: '38',
  OH: '39',
  OK: '40',
  OR: '41',
  PA: '42',
  RI: '44',
  SC: '45',
  SD: '46',
  TN: '47',
  TX: '48',
  UT: '49',
  VT: '50',
  VA: '51',
  WA: '53',
  WV: '54',
  WI: '55',
  WY: '56',
};

describe('US county maps', () => {
  it('exposes 50 states with the expected county-level region counts', () => {
    expect(COUNTY_MAPS.map((map) => map.baseMap)).toEqual([
      'us_counties_ak',
      'us_counties_al',
      'us_counties_az',
      'us_counties_ar',
      'us_counties_ca',
      'us_counties_co',
      'us_counties_ct',
      'us_counties_de',
      'us_counties_fl',
      'us_counties_ga',
      'us_counties_hi',
      'us_counties_id',
      'us_counties_il',
      'us_counties_in',
      'us_counties_ia',
      'us_counties_ks',
      'us_counties_ky',
      'us_counties_la',
      'us_counties_me',
      'us_counties_md',
      'us_counties_ma',
      'us_counties_mi',
      'us_counties_mn',
      'us_counties_ms',
      'us_counties_mo',
      'us_counties_mt',
      'us_counties_ne',
      'us_counties_nv',
      'us_counties_nh',
      'us_counties_nj',
      'us_counties_nm',
      'us_counties_ny',
      'us_counties_nc',
      'us_counties_nd',
      'us_counties_oh',
      'us_counties_ok',
      'us_counties_or',
      'us_counties_pa',
      'us_counties_ri',
      'us_counties_sc',
      'us_counties_sd',
      'us_counties_tn',
      'us_counties_tx',
      'us_counties_ut',
      'us_counties_vt',
      'us_counties_va',
      'us_counties_wa',
      'us_counties_wv',
      'us_counties_wi',
      'us_counties_wy',
    ]);
    expect(COUNTY_MAPS.map((map) => map.countyCount)).toEqual([
      29, 67, 15, 75, 58, 64, 8, 3, 67, 159, 5, 44, 102, 92, 99, 105, 120, 64, 16, 24, 14, 83, 87,
      82, 115, 56, 93, 17, 10, 21, 33, 62, 100, 53, 88, 77, 36, 67, 5, 46, 66, 95, 254, 29, 14,
      132, 39, 55, 72, 23,
    ]);
    expect(COUNTY_MAPS.reduce((total, map) => total + map.countyCount, 0)).toBe(
      TOTAL_COUNTY_COUNT,
    );
    expect(isCountyBaseMap('us_counties_tx')).toBe(true);
    expect(isCountyBaseMap('us_counties_wi')).toBe(true);
    expect(isCountyBaseMap('world')).toBe(false);
    expect(countyMapForBaseMap('us_counties_ga')?.stateCode).toBe('GA');
    expect(countyRegionCount('us_counties_fl')).toBe(67);
    expect(countyRegionCount('us_counties_tx')).toBe(254);
    expect(countyRegionCount('us_counties_nv')).toBe(17);
    expect(countyRegionCount('europe')).toBe(0);
    expect(countyStateName('us_counties_sc')).toBe('South Carolina');
    expect(countyStateName('us_counties_ny')).toBe('New York');
    expect(countyStateName('us_counties_wi')).toBe('Wisconsin');
    expect(countyStateName('us_counties_ky')).toBe('Kentucky');
  });

  it('exposes the national county map by reusing the shared county list', () => {
    expect(US_COUNTY_TOTAL).toBe(TOTAL_COUNTY_COUNT);
    expect(COUNTY_MAPS.reduce((total, map) => total + map.countyCount, 0)).toBe(
      US_COUNTY_TOTAL,
    );
    expect(isCountyBaseMap('us_counties')).toBe(true);
    expect(isLocalBaseMapId('us_counties')).toBe(true);
    // The national map has no single state definition; it always draws the shared asset.
    expect(countyMapForBaseMap('us_counties')).toBeNull();
    expect(countyRegionCount('us_counties')).toBe(TOTAL_COUNTY_COUNT);
    expect(countyRegionCopy('us_counties').countKey).toBe('maps.counties.countyCount');
    expect(countyRegionCopy('us_counties').nameToggleKey).toBe(
      'editor.style.toggleShowCountyNames',
    );
    expect(countyStateName('us_counties')).toBe('United States');
  });

  it('ships a topology with exactly the 3,140 supported county-level regions', () => {
    expect(fc.features).toHaveLength(TOTAL_COUNTY_COUNT);
    for (const map of COUNTY_MAPS) {
      expect(featuresFor(map.stateCode), map.stateCode).toHaveLength(map.countyCount);
    }
    expect(new Set(fc.features.map((entry) => entry.id)).size).toBe(TOTAL_COUNTY_COUNT);
    const baltimore = fc.features.find((entry) => entry.id === '24510');
    expect(baltimore?.properties.name).toBe('Baltimore city');
    const stLouis = fc.features.find((entry) => entry.id === '29510');
    expect(stLouis?.properties.name).toBe('St. Louis city');
    const carsonCity = fc.features.find((entry) => entry.id === '32510');
    expect(carsonCity?.properties.name).toBe('Carson City');
    const orleans = fc.features.find((entry) => entry.id === '22071');
    expect(orleans?.properties.name).toBe('Orleans Parish');
    const anchorage = fc.features.find((entry) => entry.id === '02020');
    expect(anchorage?.properties.name).toBe('Anchorage');
  });

  it('uses 5-digit FIPS ids, accurate display names, and the right state FIPS prefix', () => {
    for (const entry of fc.features) {
      expect(String(entry.id)).toMatch(/^\d{5}$/);
      expect(entry.properties.iso3).toBe(String(entry.id));
      if (entry.properties.stateCode === 'LA') {
        expect(entry.properties.name).toMatch(/ Parish$/);
      } else if (entry.properties.stateCode === 'AK') {
        expect(entry.properties.name).not.toMatch(/ (County|Parish)$/);
      } else {
        expect(entry.properties.name).toMatch(/( County| city|^Carson City)$/);
      }
      expect(entry.properties.parentIso3).toBe('USA');
      const prefix = String(entry.id).slice(0, 2);
      const expectedPrefix = FIPS_PREFIX_BY_STATE[entry.properties.stateCode];
      expect(expectedPrefix, entry.properties.stateCode).toBeDefined();
      expect(prefix).toBe(expectedPrefix);
    }
  });

  it('uses d3-safe winding: every county is smaller than a hemisphere', () => {
    for (const entry of fc.features) {
      const area = geoArea(entry);
      expect(area, `${entry.id} spherical area`).toBeGreaterThan(0);
      expect(area, `${entry.id} spherical area`).toBeLessThan(Math.PI);
    }
  });

  it('projects every county of each state without empty or invalid paths', () => {
    for (const map of COUNTY_MAPS) {
      const counties = featuresFor(map.stateCode);
      const geometry = projectCountyMapGeometry({
        type: 'FeatureCollection',
        features: counties,
      });
      expect(geometry.countries).toHaveLength(map.countyCount);
      expect(geometry.catalog).toHaveLength(map.countyCount);
      for (const country of geometry.countries) {
        expect(country.d.length).toBeGreaterThan(0);
        expect(country.d).not.toContain('NaN');
      }
    }
  });

  it('creates county-aware default documents with a fixed Albers USA projection', () => {
    const doc = createDefaultMapDocument('us_counties_ga');
    expect(doc.baseMap).toBe('us_counties_ga');
    expect(doc.projection).toBe('albersUsa');
    expect(doc.title).toBe('Untitled Georgia Counties Map');
    expect(doc.subtitle).toBe('Click any county to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');

    const louisiana = createDefaultMapDocument('us_counties_la');
    expect(louisiana.title).toBe('Untitled Louisiana Parishes Map');
    expect(louisiana.subtitle).toBe('Click any parish to color it');

    const alaska = createDefaultMapDocument('us_counties_ak');
    expect(alaska.title).toBe('Untitled Alaska Boroughs & Census Areas Map');
    expect(alaska.subtitle).toBe('Click any borough or census area to color it');
  });

  it('round-trips county documents in the map file format and rejects other map types', () => {
    const doc = createDefaultMapDocument('us_counties_sc');
    doc.regions['45045'] = { categoryId: doc.legend[0].id, note: 'Greenville' };
    const file = serializeMapDocument(doc);
    expect(file.m).toBe('us_counties_sc');
    expect(file.r).toEqual({ '45045': [0, 'Greenville'] });

    const parsed = parseMapFileJson(JSON.stringify(file), 'us_counties_sc');
    expect(parsed.baseMap).toBe('us_counties_sc');
    expect(parsed.projection).toBe('albersUsa');
    expect(parsed.regions['45045']?.note).toBe('Greenville');

    expect(() => parseMapFileJson(JSON.stringify(file), 'us_counties_ga')).toThrow(
      MapFileError,
    );
  });
});
