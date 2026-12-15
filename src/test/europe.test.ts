import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import {
  EUROPE_MAP_FRAME,
  EUROPE_MICROSTATE_IDS,
  EUROPE_REGION_COUNT,
  EUROPE_REGION_IDS,
  europeRegionCount,
} from '../geo/europe';
import { MICROSTATES } from '../geo/microstates';
import {
  EUROPE_PROJECT_OPTIONS,
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  projectWorldGeometry,
  type CountryFeatureProperties,
  type SubdivisionFeatureProperties,
} from '../geo/useWorldGeometry';

const topoPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/topo/world-50m-iso3.json',
);

const topo = JSON.parse(readFileSync(topoPath, 'utf8')) as Topology<{
  countries: GeometryCollection<CountryFeatureProperties>;
}>;

const subdivisionsTopoPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/topo/subdivisions-50m-iso3166.json',
);

const subdivisionsTopo = JSON.parse(readFileSync(subdivisionsTopoPath, 'utf8')) as Topology<{
  subdivisions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

const topologyIds = new Set(
  topo.objects.countries.geometries.map((geometry) => String(geometry.id)),
);
const microstateIds = new Set(MICROSTATES.map((microstate) => microstate.iso3));

/**
 * Canonical Europe list, mirrored from
 * tesselmapper-backend/src/common/registries/europe.registry.ts and sorted alphabetically.
 */
const EXPECTED_EUROPE_IDS = [
  'ALA', 'ALB', 'AND', 'ARM', 'AUT', 'AZE', 'BEL', 'BGR',
  'BIH', 'BLR', 'CHE', 'CYP', 'CZE', 'DEU', 'DNK', 'ESP',
  'EST', 'FIN', 'FRA', 'FRO', 'GBR', 'GEO', 'GGY', 'GIB',
  'GRC', 'HRV', 'HUN', 'IMN', 'IRL', 'ISL', 'ITA', 'JEY',
  'KAZ', 'LIE', 'LTU', 'LUX', 'LVA', 'MCO', 'MDA', 'MKD',
  'MLT', 'MNE', 'NLD', 'NOR', 'POL', 'PRT', 'ROU', 'RUS',
  'SMR', 'SRB', 'SVK', 'SVN', 'SWE', 'TUR', 'UKR', 'VAT',
  'XKX',
];

function europeFeatureCollection(): FeatureCollection<Geometry, CountryFeatureProperties> {
  const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<
    Geometry,
    CountryFeatureProperties
  >;
  return {
    type: 'FeatureCollection',
    features: fc.features.filter((featureEntry) =>
      EUROPE_REGION_IDS.has(String(featureEntry.id ?? featureEntry.properties?.iso3 ?? '')),
    ),
  };
}

describe('Europe base map', () => {
  it('matches the canonical 57-region list shared with the backend', () => {
    expect([...EUROPE_REGION_IDS].sort()).toEqual([...EXPECTED_EUROPE_IDS].sort());
    expect(EUROPE_REGION_COUNT).toBe(57);
    // Transcontinental regions are on the map even though the world map buckets them as Asia.
    for (const iso3 of ['CYP', 'TUR', 'GEO', 'AZE', 'ARM', 'KAZ']) {
      expect(EUROPE_REGION_IDS.has(iso3), iso3).toBe(true);
    }
    // Splitting the UK replaces GBR with four nations, adding three regions.
    expect(europeRegionCount(false)).toBe(57);
    expect(europeRegionCount(true)).toBe(60);
  });

  it('gives every region a bundled polygon or a microstate pin', () => {
    const missing = EXPECTED_EUROPE_IDS.filter(
      (iso3) => !topologyIds.has(iso3) && !microstateIds.has(iso3),
    );
    expect(missing).toEqual([]);
  });

  it('keeps only the 12 European microstates as callout pins', () => {
    expect([...EUROPE_MICROSTATE_IDS].sort()).toEqual(
      ['AND', 'FRO', 'GGY', 'GIB', 'IMN', 'JEY', 'LIE', 'LUX', 'MCO', 'MLT', 'SMR', 'VAT'],
    );
  });

  it('projects a filled Europe frame, cropped at the Urals, with Cyprus included', () => {
    const bundle = projectWorldGeometry(
      europeFeatureCollection(),
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      EUROPE_PROJECT_OPTIONS,
    );

    const catalogIds = bundle.catalog.map((item) => item.iso3);
    expect(bundle.catalog).toHaveLength(EUROPE_REGION_COUNT);
    for (const iso3 of ['CYP', 'TUR', 'GEO', 'AZE', 'ARM', 'KAZ', 'GIB']) {
      expect(catalogIds, iso3).toContain(iso3);
    }
    expect(catalogIds).toContain('RUS');
    // Every region has a polygon except Gibraltar, which stays paintable through its pin.
    expect(bundle.countries).toHaveLength(EUROPE_REGION_COUNT - 1);
    expect(bundle.microstatePins).toHaveLength(12);
    expect(bundle.labelCandidates.length).toBeGreaterThanOrEqual(55);
  });

  it('keeps every Europe label and microstate pin inside the viewport', () => {
    const bundle = projectWorldGeometry(
      europeFeatureCollection(),
      'naturalEarth1',
      null,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      EUROPE_PROJECT_OPTIONS,
    );

    for (const label of bundle.labelCandidates) {
      expect(label.x, `${label.iso3} label x`).toBeGreaterThanOrEqual(0);
      expect(label.x, `${label.iso3} label x`).toBeLessThanOrEqual(MAP_VIEWBOX_WIDTH);
      expect(label.y, `${label.iso3} label y`).toBeGreaterThanOrEqual(0);
      expect(label.y, `${label.iso3} label y`).toBeLessThanOrEqual(MAP_VIEWBOX_HEIGHT);
    }
    for (const pin of bundle.microstatePins) {
      expect(pin.x, `${pin.iso3} pin x`).toBeGreaterThanOrEqual(0);
      expect(pin.x, `${pin.iso3} pin x`).toBeLessThanOrEqual(MAP_VIEWBOX_WIDTH);
      expect(pin.y, `${pin.iso3} pin y`).toBeGreaterThanOrEqual(0);
      expect(pin.y, `${pin.iso3} pin y`).toBeLessThanOrEqual(MAP_VIEWBOX_HEIGHT);
    }
  });

  it('frames Europe without spanning the Pacific', () => {
    expect(EUROPE_MAP_FRAME.west).toBeLessThan(-20);
    expect(EUROPE_MAP_FRAME.east).toBeLessThanOrEqual(60);
    expect(EUROPE_MAP_FRAME.south).toBeLessThanOrEqual(35);
    expect(EUROPE_MAP_FRAME.north).toBeGreaterThanOrEqual(70);
  });

  it('splits the UK into its four nations on the Europe map', () => {
    const subdivisions = feature(
      subdivisionsTopo,
      subdivisionsTopo.objects.subdivisions,
    ) as unknown as FeatureCollection<Geometry, SubdivisionFeatureProperties>;
    const ukNations = {
      type: 'FeatureCollection',
      features: subdivisions.features.filter(
        (entry) => entry.properties.parentIso3 === 'GBR',
      ),
    } satisfies FeatureCollection<Geometry, SubdivisionFeatureProperties>;

    const bundle = projectWorldGeometry(
      europeFeatureCollection(),
      'naturalEarth1',
      ukNations,
      MAP_VIEWBOX_WIDTH,
      MAP_VIEWBOX_HEIGHT,
      MAP_PADDING,
      EUROPE_PROJECT_OPTIONS,
    );

    expect(ukNations.features).toHaveLength(4);
    expect(bundle.subdivisions.map((subdivision) => subdivision.iso3).sort()).toEqual([
      'GB-ENG',
      'GB-NIR',
      'GB-SCT',
      'GB-WLS',
    ]);
    expect(bundle.subdivisions.every((subdivision) => subdivision.d.length > 0)).toBe(true);

    const catalogIds = bundle.catalog.map((item) => item.iso3);
    expect(catalogIds).not.toContain('GBR');
    for (const iso3 of ['GB-ENG', 'GB-NIR', 'GB-SCT', 'GB-WLS']) {
      expect(catalogIds, iso3).toContain(iso3);
    }
    expect(bundle.catalog).toHaveLength(europeRegionCount(true));
    // The country label is replaced by the four nation labels.
    expect(bundle.labelCandidates.some((candidate) => candidate.iso3 === 'GBR')).toBe(false);
    expect(bundle.labelCandidates.some((candidate) => candidate.iso3 === 'GB-SCT')).toBe(true);
  });
});
