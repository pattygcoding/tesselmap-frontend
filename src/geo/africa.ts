import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { CONTINENT_BY_ISO3 } from './continents';
import { MICROSTATES } from './microstates';
import { extractOverseasFeature } from './overseasTerritories';
import type { CountryFeatureProperties } from './useWorldGeometry';

/**
 * Regions painted on the Africa base map: the continent bucket (54 sovereign countries plus
 * Western Sahara) and the French departments of Mayotte and Réunion, which the world topology
 * folds into France's geometry.
 */
export const AFRICA_REGION_IDS: ReadonlySet<string> = new Set(
  [...CONTINENT_BY_ISO3.entries()]
    .filter(([, continent]) => continent === 'africa')
    .map(([iso3]) => iso3),
);

export const AFRICA_REGION_COUNT = AFRICA_REGION_IDS.size;

/** The Indian Ocean and Atlantic island states keep clickable callout pins. */
export const AFRICA_MICROSTATE_IDS: ReadonlySet<string> = new Set(
  MICROSTATES.filter((microstate) => AFRICA_REGION_IDS.has(microstate.iso3)).map(
    (microstate) => microstate.iso3,
  ),
);

/**
 * Lon/lat frame the Africa projection fits to. It includes Cabo Verde in the west, the
 * Seychelles and Mauritius in the east, and the Mediterranean coast in the north.
 */
export const AFRICA_MAP_FRAME = {
  west: -26,
  south: -36,
  east: 58,
  north: 38,
} as const;

const MAYOTTE_BOUNDS = { west: 44.8, south: -13.2, east: 45.4, north: -12.5 } as const;
const REUNION_BOUNDS = { west: 55.1, south: -21.5, east: 56, north: -20.7 } as const;

/**
 * Filters the world topology down to the Africa map. France is removed and replaced by its
 * Mayotte and Réunion polygons under their real ISO codes.
 */
export function buildAfricaFeatureCollection(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
): FeatureCollection<Geometry, CountryFeatureProperties> {
  const features: Feature<Geometry, CountryFeatureProperties>[] = [];
  for (const feature of fc.features) {
    const iso3 = String(feature.id ?? feature.properties?.iso3 ?? '');
    if (AFRICA_REGION_IDS.has(iso3)) {
      features.push(feature);
    } else if (iso3 === 'FRA') {
      const mayotte = extractOverseasFeature(feature, MAYOTTE_BOUNDS, 'MYT', 'Mayotte');
      const reunion = extractOverseasFeature(feature, REUNION_BOUNDS, 'REU', 'Réunion');
      if (mayotte) features.push(mayotte);
      if (reunion) features.push(reunion);
    }
  }
  return { type: 'FeatureCollection', features };
}
