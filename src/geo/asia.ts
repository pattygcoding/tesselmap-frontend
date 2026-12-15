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
 * Lon/lat outline used to fit the Asia projection. A rectangle spanning 25°E–180°E made
 * Natural Earth 1 include the empty North Pacific and Arctic corners, so Asia rendered at
 * about 44% of the viewport width and 66% of its height. This ring hugs the continent's
 * extremes: Turkey and the Levant, Siberia, Chukotka, Japan, Indonesia, and Arabia.
 */
export const ASIA_FIT_POLYGON = [
  [25, 36],
  [28, 70],
  [60, 80],
  [105, 82],
  [180, 66],
  [170, 60],
  [155, 50],
  [145, 44],
  [131, 31],
  [141, -10],
  [119, -10],
  [103, -5],
  [94, 6],
  [80, 5],
  [73, 3],
  [60, 12],
  [43, 12],
  [35, 28],
  [25, 36],
] as const;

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
