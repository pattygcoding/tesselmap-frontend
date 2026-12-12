import { REGION_DELTA_BY_SUBDIVISION } from '../lib/subdivisions';
import { CONTINENT_BY_ISO3 } from './continents';
import { MICROSTATES } from './microstates';

/**
 * Regions painted on the Europe base map: the world map's Europe continent bucket plus
 * Cyprus. The world map buckets Cyprus under Asia (the UN regional split), but every
 * Europe map includes it because it is an EU member. Russia stays in: it belongs to the
 * Europe bucket, and the frame crops its Asian landmass at 60°E.
 */
export const EUROPE_REGION_IDS: ReadonlySet<string> = new Set([
  ...[...CONTINENT_BY_ISO3.entries()]
    .filter(([, continent]) => continent === 'europe')
    .map(([iso3]) => iso3),
  'CYP',
]);

export const EUROPE_REGION_COUNT = EUROPE_REGION_IDS.size;

/**
 * Region count for the Europe map. Splitting the UK replaces GBR with England, Scotland,
 * Wales, and Northern Ireland, so the count grows by three.
 */
export function europeRegionCount(ukNationsSplit: boolean): number {
  return (
    EUROPE_REGION_COUNT +
    (ukNationsSplit ? REGION_DELTA_BY_SUBDIVISION.showUkNations : 0)
  );
}

/** Europe's microstates and small territories; only these keep pins on the Europe map. */
export const EUROPE_MICROSTATE_IDS: ReadonlySet<string> = new Set(
  MICROSTATES.filter((microstate) => EUROPE_REGION_IDS.has(microstate.iso3)).map(
    (microstate) => microstate.iso3,
  ),
);

/**
 * Lon/lat frame the Europe projection fits to. The east edge crops Russia at the Urals so
 * the map stays regional; shapes outside the frame (overseas territories such as French
 * Guiana, the Azores, and the Canaries) are clipped instead of dragging the fit outwards.
 */
export const EUROPE_MAP_FRAME = {
  west: -25,
  south: 33,
  east: 60,
  north: 72,
} as const;
