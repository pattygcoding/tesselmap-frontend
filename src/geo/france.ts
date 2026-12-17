/**
 * Metropolitan France's 13 regions: 12 continental regions plus Corsica. Region ids are
 * ISO 3166-2 codes (FR-ARA Auvergne-Rhône-Alpes … FR-PAC Provence-Alpes-Côte d'Azur).
 * The five overseas regions stay on the world, Caribbean, South America, and Africa maps.
 */
export const FRANCE_REGION_COUNT = 13;

/** Covers metropolitan France and Corsica; the overseas regions sit far outside this frame. */
export const FRANCE_MAP_FRAME = { west: -5.5, south: 41, east: 9.8, north: 51.5 } as const;
