import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { CONTINENT_BY_ISO3 } from './continents';
import { extractOverseasFeature } from './overseasTerritories';
import type { CountryFeatureProperties } from './useWorldGeometry';

/**
 * Regions painted on the South America base map: the 14-region South America bucket of the
 * continent registry (12 sovereign countries, French Guiana, and the Falkland Islands).
 */
export const SOUTH_AMERICA_REGION_IDS: ReadonlySet<string> = new Set(
  [...CONTINENT_BY_ISO3.entries()]
    .filter(([, continent]) => continent === 'south-america')
    .map(([iso3]) => iso3),
);

export const SOUTH_AMERICA_REGION_COUNT = SOUTH_AMERICA_REGION_IDS.size;

/**
 * Lon/lat frame the South America projection fits to. It crops Central America, the Caribbean,
 * and the Galápagos so the map stays continental; every included region fits inside it.
 */
export const SOUTH_AMERICA_MAP_FRAME = {
  west: -88,
  south: -57,
  east: -30,
  north: 15,
} as const;

/**
 * The world topology folds French Guiana into France's geometry, so it has no GUF feature.
 * These bounds isolate the Guiana polygon (Guadeloupe and the other French overseas parts
 * sit above 14°N and are excluded).
 */
const FRENCH_GUIANA_BOUNDS = { west: -56, south: 1, east: -50, north: 7 } as const;

/** Extracts the French Guiana polygons from France's feature and relabels them as GUF. */
export function extractFrenchGuiana(
  feature: Feature<Geometry, CountryFeatureProperties>,
): Feature<Geometry, CountryFeatureProperties> | null {
  return extractOverseasFeature(feature, FRENCH_GUIANA_BOUNDS, 'GUF', 'French Guiana');
}

/**
 * Filters the world topology down to the South America map. France is removed and replaced by
 * its Guiana polygon under the real ISO code GUF, so painting it colors French Guiana only.
 */
export function buildSouthAmericaFeatureCollection(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
): FeatureCollection<Geometry, CountryFeatureProperties> {
  const features: Feature<Geometry, CountryFeatureProperties>[] = [];
  for (const feature of fc.features) {
    const iso3 = String(feature.id ?? feature.properties?.iso3 ?? '');
    if (SOUTH_AMERICA_REGION_IDS.has(iso3)) {
      features.push(feature);
    } else if (iso3 === 'FRA') {
      const guiana = extractFrenchGuiana(feature);
      if (guiana) features.push(guiana);
    }
  }
  return { type: 'FeatureCollection', features };
}
