/**
 * "Break up country" display flags. Each key replaces one country polygon with its
 * subdivisions; region ids for those subdivisions are ISO 3166-2 codes (US states use
 * their 2-letter USPS codes).
 */
export type SubdivisionKey =
  | 'showUsStates'
  | 'showCanadaProvinces'
  | 'showUkNations'
  | 'showAustraliaStates';

export type SubdivisionFlags = Record<SubdivisionKey, boolean>;

export const SUBDIVISION_KEYS: readonly SubdivisionKey[] = [
  'showUsStates',
  'showCanadaProvinces',
  'showUkNations',
  'showAustraliaStates',
];

/** ISO-3 of the country each subdivision group replaces. */
export const PARENT_ISO3_BY_SUBDIVISION: Record<SubdivisionKey, string> = {
  showUsStates: 'USA',
  showCanadaProvinces: 'CAN',
  showUkNations: 'GBR',
  showAustraliaStates: 'AUS',
};

/** Net change in region count when the country shape is replaced (subdivisions - 1). */
export const REGION_DELTA_BY_SUBDIVISION: Record<SubdivisionKey, number> = {
  showUsStates: 49,
  showCanadaProvinces: 12,
  showUkNations: 3,
  showAustraliaStates: 7,
};

export const NO_SUBDIVISIONS: SubdivisionFlags = {
  showUsStates: false,
  showCanadaProvinces: false,
  showUkNations: false,
  showAustraliaStates: false,
};

/** Parents that currently render as subdivisions, e.g. `['USA', 'CAN']`. */
export function enabledSubdivisionParents(flags: SubdivisionFlags): string[] {
  return SUBDIVISION_KEYS.filter((key) => flags[key]).map(
    (key) => PARENT_ISO3_BY_SUBDIVISION[key],
  );
}

/**
 * Region count shown before the backend's `init` event arrives. Base counts are the
 * country and all-region totals; each enabled subdivision group swaps one country for
 * its parts.
 */
export function regionTotalForScope(
  scope: 'countries' | 'all_regions',
  flags: SubdivisionFlags,
): number {
  const base = scope === 'all_regions' ? 231 : 197;
  return SUBDIVISION_KEYS.reduce(
    (total, key) => total + (flags[key] ? REGION_DELTA_BY_SUBDIVISION[key] : 0),
    base,
  );
}
