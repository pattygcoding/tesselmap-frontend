import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { MICROSTATES } from './microstates';
import type { CountryFeatureProperties } from './useWorldGeometry';

/**
 * Regions painted on the Middle East base map: 17 countries using the broad definition
 * (Western Asia plus Egypt, Cyprus, and Turkey) — the six Gulf states (Bahrain, Kuwait,
 * Oman, Qatar, Saudi Arabia, the UAE), the Levant and Iraq (Iraq, Israel, Jordan,
 * Lebanon, Palestine, Syria), Iran, Turkey, Cyprus, Egypt, and Yemen. Egypt also appears
 * on the Africa map and Turkey on the Europe map; each regional map paints the whole
 * country. Geometry comes from the shared world topology, so this map adds no asset.
 */
export const MIDDLE_EAST_REGION_IDS: ReadonlySet<string> = new Set([
  'ARE',
  'BHR',
  'CYP',
  'EGY',
  'IRN',
  'IRQ',
  'ISR',
  'JOR',
  'KWT',
  'LBN',
  'OMN',
  'PSE',
  'QAT',
  'SAU',
  'SYR',
  'TUR',
  'YEM',
]);

export const MIDDLE_EAST_REGION_COUNT = MIDDLE_EAST_REGION_IDS.size;

/** Bahrain keeps a clickable callout pin, like on the world and Asia maps. */
export const MIDDLE_EAST_MICROSTATE_IDS: ReadonlySet<string> = new Set(
  MICROSTATES.filter((microstate) => MIDDLE_EAST_REGION_IDS.has(microstate.iso3)).map(
    (microstate) => microstate.iso3,
  ),
);

/**
 * Lon/lat frame the Middle East projection fits to: Egypt's western border in the west,
 * Iran's eastern border in the east, Yemen's south coast in the south, and Turkey's Black
 * Sea coast in the north.
 */
export const MIDDLE_EAST_MAP_FRAME = {
  west: 24.5,
  south: 11.5,
  east: 64,
  north: 43,
} as const;

export function buildMiddleEastFeatureCollection(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
): FeatureCollection<Geometry, CountryFeatureProperties> {
  const features: Feature<Geometry, CountryFeatureProperties>[] = [];
  for (const feature of fc.features) {
    const iso3 = String(feature.id ?? feature.properties?.iso3 ?? '');
    if (MIDDLE_EAST_REGION_IDS.has(iso3)) features.push(feature);
  }
  return { type: 'FeatureCollection', features };
}
