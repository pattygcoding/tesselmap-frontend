/**
 * Spain's 19 first-level regions: 17 autonomous communities plus the autonomous cities of
 * Ceuta and Melilla. Region ids are ISO 3166-2 codes (ES-AN Andalusia … ES-VC Valencian
 * Community).
 */
export const SPAIN_REGION_COUNT = 19;

/**
 * Covers the mainland and the Balearic Islands, plus the Canary Islands and the North
 * African autonomous cities of Ceuta and Melilla.
 */
export const SPAIN_MAP_FRAME = { west: -18.5, south: 27.5, east: 4.5, north: 44 } as const;
