import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { MICROSTATES } from './microstates';
import { extractOverseasFeature } from './overseasTerritories';
import type { CountryFeatureProperties } from './useWorldGeometry';

/**
 * Regions painted on the Caribbean base map: the Lucayan archipelago, the Greater Antilles,
 * and the Lesser Antilles. Bermuda, Central America, and the South American mainland are
 * deliberately outside this map.
 */
export const CARIBBEAN_REGION_IDS: ReadonlySet<string> = new Set([
  'ABW', 'AIA', 'ATG', 'BES', 'BHS', 'BLM', 'BRB', 'CUB',
  'CUW', 'CYM', 'DMA', 'DOM', 'GLP', 'GRD', 'HTI', 'JAM',
  'KNA', 'LCA', 'MAF', 'MSR', 'MTQ', 'PRI', 'SXM', 'TCA',
  'TTO', 'VCT', 'VGB', 'VIR',
]);

export const CARIBBEAN_REGION_COUNT = CARIBBEAN_REGION_IDS.size;

/** Small Caribbean islands keep clickable callout pins on this regional map. */
export const CARIBBEAN_MICROSTATE_IDS: ReadonlySet<string> = new Set(
  MICROSTATES.filter((microstate) => CARIBBEAN_REGION_IDS.has(microstate.iso3)).map(
    (microstate) => microstate.iso3,
  ),
);

/**
 * Lon/lat frame the Caribbean projection fits to: the Bahamas in the north, Trinidad in the
 * south, and the Lesser Antilles in the east. Bermuda sits outside the Caribbean Sea and is
 * not part of this map.
 */
export const CARIBBEAN_MAP_FRAME = {
  west: -86,
  south: 8.5,
  east: -57,
  north: 28.5,
} as const;

const MARTINIQUE_BOUNDS = { west: -62, south: 14, east: -60, north: 15 } as const;
const GUADELOUPE_BOUNDS = { west: -62, south: 15.5, east: -60, north: 17 } as const;
const CARIBBEAN_NETHERLANDS_BOUNDS = { west: -70, south: 11, east: -62, north: 18.5 } as const;

/**
 * Filters the world topology down to the Caribbean map. France is replaced by Guadeloupe and
 * Martinique, and the Netherlands by Bonaire, Saba, and Sint Eustatius (Caribbean Netherlands).
 */
export function buildCaribbeanFeatureCollection(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
): FeatureCollection<Geometry, CountryFeatureProperties> {
  const features: Feature<Geometry, CountryFeatureProperties>[] = [];
  for (const feature of fc.features) {
    const iso3 = String(feature.id ?? feature.properties?.iso3 ?? '');
    if (CARIBBEAN_REGION_IDS.has(iso3)) {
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
