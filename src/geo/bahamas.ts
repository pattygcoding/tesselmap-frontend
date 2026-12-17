/**
 * The Bahamas' 30 districts shipped by Natural Earth (ISO 3166-2 codes BS-AK Acklins … BS-WG
 * West Grand Bahama; New Providence's placeholder NE code BS-X01~ is mapped to BS-NP). Grand
 * Cay and Hope Town are too small to appear in the 10m admin-1 layer.
 */
export const BAHAMAS_REGION_COUNT = 30;

/** Covers the whole archipelago, from the Bimini and Grand Bahama banks down to Inagua. */
export const BAHAMAS_MAP_FRAME = { west: -80, south: 20.5, east: -72.5, north: 27.2 } as const;
