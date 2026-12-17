/**
 * Sweden's 21 counties (län), sorted in Swedish alphabetical order (a–z, å, ä, ö),
 * shipped by Natural Earth with their current ISO 3166-2 letter codes (`SE-AB` Stockholm
 * … `SE-Z` Jämtland). Gotland (`SE-I`) is a county in its own right and stays in the map.
 */
export const SWEDEN_REGION_COUNT = 21;

/** Covers the whole of Sweden, from Skåne in the south to Norrbotten in the far north. */
export const SWEDEN_MAP_FRAME = { west: 10.7, south: 55.0, east: 24.6, north: 69.4 } as const;
