/**
 * The Netherlands' 12 European provinces, shipped by Natural Earth with their current
 * ISO 3166-2 letter codes (`NL-DR` Drenthe … `NL-ZH` South Holland). The Caribbean
 * special municipalities (Bonaire, Saba, Sint Eustatius) are outside the map frame.
 */
export const NETHERLANDS_REGION_COUNT = 12;

/** Covers the European Netherlands, from Zeeland in the southwest to Groningen in the northeast. */
export const NETHERLANDS_MAP_FRAME = { west: 3.0, south: 50.5, east: 7.6, north: 53.9 } as const;
