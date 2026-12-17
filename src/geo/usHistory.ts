import type { MessageKey } from '@/i18n';
import type { UsHistoryEraId } from '@/lib/contract/mapContract';

export interface UsHistoryEra {
  id: UsHistoryEraId;
  /** Year span shown in prompts, e.g. `1776–1783`. */
  range: string;
  /**
   * Last statehood year the era includes; null for the present era. It usually matches the
   * era's end year, but 1912–1959 is the 48-star period, so Alaska and Hawaii (1959) belong
   * to the next era and the 1912–1959 map shows the 48 states.
   */
  admittedThrough: number | null;
  /** i18n key of the selector option label. */
  labelKey: MessageKey;
}

/**
 * The eras of the US history map. Each era shows the states admitted to the Union by the
 * end of its year span (the thirteen original states count from 1776), drawn on today's
 * state borders, so the map fills in as the country grows.
 */
export const US_HISTORY_ERAS: readonly UsHistoryEra[] = [
  {
    id: '1776-1783',
    range: '1776–1783',
    admittedThrough: 1783,
    labelKey: 'usHistory.eras.revolutionary',
  },
  {
    id: '1783-1803',
    range: '1783–1803',
    admittedThrough: 1803,
    labelKey: 'usHistory.eras.earlyRepublic',
  },
  {
    id: '1803-1818',
    range: '1803–1818',
    admittedThrough: 1818,
    labelKey: 'usHistory.eras.louisianaPurchase',
  },
  {
    id: '1818-1845',
    range: '1818–1845',
    admittedThrough: 1845,
    labelKey: 'usHistory.eras.westwardExpansion',
  },
  {
    id: '1845-1848',
    range: '1845–1848',
    admittedThrough: 1848,
    labelKey: 'usHistory.eras.manifestDestiny',
  },
  {
    id: '1848-1853',
    range: '1848–1853',
    admittedThrough: 1853,
    labelKey: 'usHistory.eras.mexicanCession',
  },
  {
    id: '1853-1861',
    range: '1853–1861',
    admittedThrough: 1861,
    labelKey: 'usHistory.eras.roadToCivilWar',
  },
  {
    id: '1861-1865',
    range: '1861–1865',
    admittedThrough: 1865,
    labelKey: 'usHistory.eras.civilWar',
  },
  {
    id: '1865-1867',
    range: '1865–1867',
    admittedThrough: 1867,
    labelKey: 'usHistory.eras.reconstruction',
  },
  {
    id: '1867-1889',
    range: '1867–1889',
    admittedThrough: 1889,
    labelKey: 'usHistory.eras.postWarExpansion',
  },
  {
    id: '1889-1912',
    range: '1889–1912',
    admittedThrough: 1912,
    labelKey: 'usHistory.eras.continentalCompletion',
  },
  {
    id: '1912-1959',
    range: '1912–1959',
    admittedThrough: 1912,
    labelKey: 'usHistory.eras.fortyEightStates',
  },
  {
    id: '1959-present',
    range: '1959–Present',
    admittedThrough: null,
    labelKey: 'usHistory.eras.fiftyStates',
  },
];

/** The era the history map opens on: the present-day 50 states. */
export const DEFAULT_US_HISTORY_ERA: UsHistoryEraId = '1959-present';

/**
 * Year each state joined the Union (or ratified the Constitution for the original thirteen).
 * The thirteen original states are dated to 1776, the founding year of the map.
 */
const STATE_ADMISSION_YEARS: Readonly<Record<string, number>> = {
  DE: 1776,
  PA: 1776,
  NJ: 1776,
  GA: 1776,
  CT: 1776,
  MA: 1776,
  MD: 1776,
  SC: 1776,
  NH: 1776,
  VA: 1776,
  NY: 1776,
  NC: 1776,
  RI: 1776,
  VT: 1791,
  KY: 1792,
  TN: 1796,
  OH: 1803,
  LA: 1812,
  IN: 1816,
  MS: 1817,
  IL: 1818,
  AL: 1819,
  ME: 1820,
  MO: 1821,
  AR: 1836,
  MI: 1837,
  FL: 1845,
  TX: 1845,
  IA: 1846,
  WI: 1848,
  CA: 1850,
  MN: 1858,
  OR: 1859,
  KS: 1861,
  WV: 1863,
  NV: 1864,
  NE: 1867,
  CO: 1876,
  ND: 1889,
  SD: 1889,
  MT: 1889,
  WA: 1889,
  ID: 1890,
  WY: 1890,
  UT: 1896,
  OK: 1907,
  NM: 1912,
  AZ: 1912,
  AK: 1959,
  HI: 1959,
};

export function isUsHistoryEraId(value: unknown): value is UsHistoryEraId {
  return typeof value === 'string' && US_HISTORY_ERAS.some((era) => era.id === value);
}

export function usHistoryEraFor(id: UsHistoryEraId): UsHistoryEra {
  return (
    US_HISTORY_ERAS.find((era) => era.id === id) ?? US_HISTORY_ERAS[US_HISTORY_ERAS.length - 1]
  );
}

/** USPS codes of the states admitted by the end of the era, in code order. */
export function usHistoryStatesForEra(id: UsHistoryEraId): readonly string[] {
  const era = usHistoryEraFor(id);
  return Object.keys(STATE_ADMISSION_YEARS)
    .filter(
      (code) =>
        era.admittedThrough === null || STATE_ADMISSION_YEARS[code] <= era.admittedThrough,
    )
    .sort();
}

/** Number of states a history-map AI run has to populate for the era. */
export function usHistoryStateCount(id: UsHistoryEraId): number {
  return usHistoryStatesForEra(id).length;
}

export interface UsHistoryTerritory {
  /** Region code: `TER-` plus two letters; matches the parser and map-file code format. */
  id: string;
  /** Display name of the territory at the era's snapshot, e.g. `Indian Territory`. */
  name: string;
  /** Present-day state codes whose land is dissolved into the territory's shape. */
  states: readonly string[];
}

/** Territory region ids start with this prefix (e.g. `TER-OK`). */
export const US_HISTORY_TERRITORY_PREFIX = 'TER-';

export function isUsHistoryTerritoryId(id: string): boolean {
  return id.startsWith(US_HISTORY_TERRITORY_PREFIX);
}

/**
 * Territories that existed at each era's snapshot (the end of the era), shown as extra
 * regions when the map's territories option is on. Each territory's shape is the union of
 * the present-day states whose land it covered at that time — a documented approximation,
 * since historic territory lines often cut across modern state borders. Land that belonged
 * to no recognized territory of a present-day state is left uncolored, and the map never
 * shows today's five inhabited territories (Puerto Rico, Guam, etc.) on the history map.
 *
 * Keep in sync with scripts/build-us-history-topo.mjs and the backend registry.
 */
export const US_HISTORY_ERA_TERRITORIES: Readonly<
  Partial<Record<UsHistoryEraId, readonly UsHistoryTerritory[]>>
> = {
  '1783-1803': [
    // Northwest Territory remainder after Ohio statehood; Mississippi Territory (1798).
    { id: 'TER-IN', name: 'Indiana Territory', states: ['IN', 'IL', 'MI', 'WI'] },
    { id: 'TER-MS', name: 'Mississippi Territory', states: ['MS', 'AL'] },
  ],
  '1803-1818': [
    // Michigan Territory (1805, Wisconsin attached 1818); Alabama Territory (1817).
    { id: 'TER-MI', name: 'Michigan Territory', states: ['MI', 'WI'] },
    { id: 'TER-AL', name: 'Alabama Territory', states: ['AL'] },
  ],
  '1818-1845': [
    { id: 'TER-WI', name: 'Wisconsin Territory', states: ['WI'] },
    { id: 'TER-IA', name: 'Iowa Territory', states: ['IA'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1845-1848': [
    // Oregon Territory (Aug 1848); Indian Territory (1834).
    { id: 'TER-OR', name: 'Oregon Territory', states: ['OR', 'WA', 'ID'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1848-1853': [
    { id: 'TER-OR', name: 'Oregon Territory', states: ['OR'] },
    { id: 'TER-WA', name: 'Washington Territory', states: ['WA', 'ID'] },
    { id: 'TER-MN', name: 'Minnesota Territory', states: ['MN'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT', 'NV'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM', 'AZ'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1853-1861': [
    // Washington Territory reaches Montana until 1863; Nebraska Territory reaches Wyoming.
    { id: 'TER-WA', name: 'Washington Territory', states: ['WA', 'ID', 'MT'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM', 'AZ'] },
    { id: 'TER-NE', name: 'Nebraska Territory', states: ['NE', 'WY'] },
    { id: 'TER-DK', name: 'Dakota Territory', states: ['ND', 'SD'] },
    { id: 'TER-CO', name: 'Colorado Territory', states: ['CO'] },
    { id: 'TER-NV', name: 'Nevada Territory', states: ['NV'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1861-1865': [
    { id: 'TER-WA', name: 'Washington Territory', states: ['WA'] },
    // Idaho Territory covers Wyoming until Wyoming Territory is organized in 1868.
    { id: 'TER-ID', name: 'Idaho Territory', states: ['ID', 'WY'] },
    { id: 'TER-MT', name: 'Montana Territory', states: ['MT'] },
    { id: 'TER-DK', name: 'Dakota Territory', states: ['ND', 'SD'] },
    { id: 'TER-NE', name: 'Nebraska Territory', states: ['NE'] },
    { id: 'TER-CO', name: 'Colorado Territory', states: ['CO'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM'] },
    { id: 'TER-AZ', name: 'Arizona Territory', states: ['AZ'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1865-1867': [
    { id: 'TER-WA', name: 'Washington Territory', states: ['WA'] },
    { id: 'TER-ID', name: 'Idaho Territory', states: ['ID', 'WY'] },
    { id: 'TER-MT', name: 'Montana Territory', states: ['MT'] },
    { id: 'TER-DK', name: 'Dakota Territory', states: ['ND', 'SD'] },
    { id: 'TER-CO', name: 'Colorado Territory', states: ['CO'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM'] },
    { id: 'TER-AZ', name: 'Arizona Territory', states: ['AZ'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
  ],
  '1867-1889': [
    { id: 'TER-ID', name: 'Idaho Territory', states: ['ID'] },
    { id: 'TER-WY', name: 'Wyoming Territory', states: ['WY'] },
    { id: 'TER-UT', name: 'Utah Territory', states: ['UT'] },
    { id: 'TER-NM', name: 'New Mexico Territory', states: ['NM'] },
    { id: 'TER-AZ', name: 'Arizona Territory', states: ['AZ'] },
    { id: 'TER-OK', name: 'Indian Territory', states: ['OK'] },
    { id: 'TER-AK', name: 'District of Alaska', states: ['AK'] },
  ],
  '1889-1912': [
    { id: 'TER-AK', name: 'Alaska Territory', states: ['AK'] },
    { id: 'TER-HI', name: 'Hawaii Territory', states: ['HI'] },
  ],
  '1912-1959': [
    { id: 'TER-AK', name: 'Alaska Territory', states: ['AK'] },
    { id: 'TER-HI', name: 'Hawaii Territory', states: ['HI'] },
  ],
};

/** The territories displayed for the era (empty when none were recognized then). */
export function usHistoryTerritoriesForEra(id: UsHistoryEraId): readonly UsHistoryTerritory[] {
  return US_HISTORY_ERA_TERRITORIES[id] ?? [];
}

/**
 * Region count for a history-map AI run: the era's states, plus the era's territories when
 * the map's territories option is on.
 */
export function usHistoryRegionCount(id: UsHistoryEraId, includeTerritories = false): number {
  return (
    usHistoryStateCount(id) + (includeTerritories ? usHistoryTerritoriesForEra(id).length : 0)
  );
}

/**
 * Historic borders folded into the era's state shapes (built into
 * public/topo/us-history-10m-usps.json by scripts/build-us-history-topo.mjs): target state
 * code -> state codes shown as part of it. Maine was part of Massachusetts until 1820, West
 * Virginia part of Virginia until 1863, and the 1776–1783 era also keeps Kentucky with
 * Virginia, Tennessee with North Carolina, and Alabama + Mississippi with Georgia.
 * Keep in sync with the build script and the backend registry.
 */
export const US_HISTORY_ERA_MERGES: Readonly<
  Partial<Record<UsHistoryEraId, Readonly<Record<string, readonly string[]>>>>
> = {
  '1776-1783': { VA: ['WV', 'KY'], NC: ['TN'], GA: ['AL', 'MS'], MA: ['ME'] },
  '1783-1803': { VA: ['WV'], MA: ['ME'] },
  '1803-1818': { VA: ['WV'], MA: ['ME'] },
  '1818-1845': { VA: ['WV'] },
  '1845-1848': { VA: ['WV'] },
  '1848-1853': { VA: ['WV'] },
  '1853-1861': { VA: ['WV'] },
};

/** The state codes folded into another state's shape for the era (empty when borders match today). */
export function usHistoryMergedStates(
  id: UsHistoryEraId,
): Readonly<Record<string, readonly string[]>> {
  return US_HISTORY_ERA_MERGES[id] ?? {};
}
