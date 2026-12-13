import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { CONTINENT_BY_ISO3 } from './continents';
import { extractOverseasFeature } from './overseasTerritories';
import { MICROSTATES } from './microstates';
import type { CountryFeatureProperties } from './useWorldGeometry';

/**
 * Regions painted on the North America base map: the continent bucket (Canada, the United
 * States, Mexico, Central America, the Caribbean, and Greenland) plus Guadeloupe, Martinique,
 * and the Caribbean Netherlands, which the world topology folds into France and the
 * Netherlands.
 */
export const NORTH_AMERICA_REGION_IDS: ReadonlySet<string> = new Set(
  [...CONTINENT_BY_ISO3.entries()]
    .filter(([, continent]) => continent === 'north-america')
    .map(([iso3]) => iso3),
);

export const NORTH_AMERICA_REGION_COUNT = NORTH_AMERICA_REGION_IDS.size;

/** Small Caribbean islands keep clickable callout pins on this regional map. */
export const NORTH_AMERICA_MICROSTATE_IDS: ReadonlySet<string> = new Set(
  MICROSTATES.filter((microstate) => NORTH_AMERICA_REGION_IDS.has(microstate.iso3)).map(
    (microstate) => microstate.iso3,
  ),
);

/**
 * Lon/lat frame the North America projection fits to. It includes Alaska, all of Greenland,
 * and Panama, while cropping Iceland, South America, and the far Pacific.
 */
export const NORTH_AMERICA_MAP_FRAME = {
  west: -170,
  south: 5,
  east: -10,
  north: 84,
} as const;

const MARTINIQUE_BOUNDS = { west: -62, south: 14, east: -60, north: 15 } as const;
const GUADELOUPE_BOUNDS = { west: -62, south: 15.5, east: -60, north: 17 } as const;
const CARIBBEAN_NETHERLANDS_BOUNDS = { west: -70, south: 11, east: -62, north: 18.5 } as const;

/**
 * Filters the world topology down to the North America map. France is removed and replaced by
 * its Martinique and Guadeloupe polygons; the Netherlands by the Caribbean Netherlands.
 */
export function buildNorthAmericaFeatureCollection(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
): FeatureCollection<Geometry, CountryFeatureProperties> {
  const features: Feature<Geometry, CountryFeatureProperties>[] = [];
  for (const feature of fc.features) {
    const iso3 = String(feature.id ?? feature.properties?.iso3 ?? '');
    if (NORTH_AMERICA_REGION_IDS.has(iso3)) {
      features.push(feature);
    } else if (iso3 === 'FRA') {
      const martinique = extractOverseasFeature(
        feature,
        MARTINIQUE_BOUNDS,
        'MTQ',
        'Martinique',
      );
      const guadeloupe = extractOverseasFeature(
        feature,
        GUADELOUPE_BOUNDS,
        'GLP',
        'Guadeloupe',
      );
      if (martinique) features.push(martinique);
      if (guadeloupe) features.push(guadeloupe);
    } else if (iso3 === 'NLD') {
      const caribbeanNetherlands = extractOverseasFeature(
        feature,
        CARIBBEAN_NETHERLANDS_BOUNDS,
        'BES',
        'Caribbean Netherlands',
      );
      if (caribbeanNetherlands) features.push(caribbeanNetherlands);
    }
  }
  return { type: 'FeatureCollection', features };
}
