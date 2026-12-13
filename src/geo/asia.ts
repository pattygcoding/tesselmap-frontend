import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { CONTINENT_BY_ISO3 } from './continents';
import { MICROSTATES } from './microstates';
import type { CountryFeatureProperties } from './useWorldGeometry';

/**
 * Regions painted on the Asia base map: the 51-region Asia bucket of the continent registry
 * plus Russia, whose Asian landmass is the continent's largest. Russia stays in the world
 * map's Europe bucket, so painting it here colors the whole country.
 */
export const ASIA_REGION_IDS: ReadonlySet<string> = new Set([
  ...[...CONTINENT_BY_ISO3.entries()]
    .filter(([, continent]) => continent === 'asia')
    .map(([iso3]) => iso3),
  'RUS',
]);

export const ASIA_REGION_COUNT = ASIA_REGION_IDS.size;

/** The Gulf, Southeast Asian, and small-territory pins on this regional map. */
export const ASIA_MICROSTATE_IDS: ReadonlySet<string> = new Set(
  MICROSTATES.filter((microstate) => ASIA_REGION_IDS.has(microstate.iso3)).map(
    (microstate) => microstate.iso3,
  ),
);

/**
 * Lon/lat frame the Asia projection fits to. It runs from Turkey and the Levant to the Bering
 * Strait and from Indonesia to the Siberian Arctic. Russia west of 25°E (Kaliningrad) is
 * outside the frame and clipped.
 */
export const ASIA_MAP_FRAME = {
  west: 25,
  south: -12,
  east: 180,
  north: 82,
} as const;

export function buildAsiaFeatureCollection(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
): FeatureCollection<Geometry, CountryFeatureProperties> {
  const features: Feature<Geometry, CountryFeatureProperties>[] = [];
  for (const feature of fc.features) {
    const iso3 = String(feature.id ?? feature.properties?.iso3 ?? '');
    if (ASIA_REGION_IDS.has(iso3)) features.push(feature);
  }
  return { type: 'FeatureCollection', features };
}
