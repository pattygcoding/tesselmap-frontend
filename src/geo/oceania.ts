import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { CONTINENT_BY_ISO3 } from './continents';
import { MICROSTATES } from './microstates';
import type { CountryFeatureProperties } from './useWorldGeometry';

/** Regions painted on the Oceania base map: the 23-region Oceania bucket. */
export const OCEANIA_REGION_IDS: ReadonlySet<string> = new Set(
  [...CONTINENT_BY_ISO3.entries()]
    .filter(([, continent]) => continent === 'oceania')
    .map(([iso3]) => iso3),
);

export const OCEANIA_REGION_COUNT = OCEANIA_REGION_IDS.size;

/** The Pacific microstates and small island territories keep callout pins. */
export const OCEANIA_MICROSTATE_IDS: ReadonlySet<string> = new Set(
  MICROSTATES.filter((microstate) => OCEANIA_REGION_IDS.has(microstate.iso3)).map(
    (microstate) => microstate.iso3,
  ),
);

/**
 * Rotation that centers the map on the 180° meridian so the Pacific islands stay together
 * instead of splitting across the antimeridian.
 */
export const OCEANIA_MAP_ROTATION = [-180, 0] as const;

export function buildOceaniaFeatureCollection(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
): FeatureCollection<Geometry, CountryFeatureProperties> {
  const features: Feature<Geometry, CountryFeatureProperties>[] = [];
  for (const feature of fc.features) {
    const iso3 = String(feature.id ?? feature.properties?.iso3 ?? '');
    if (OCEANIA_REGION_IDS.has(iso3)) features.push(feature);
  }
  return { type: 'FeatureCollection', features };
}
