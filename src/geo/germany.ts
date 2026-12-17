/**
 * Germany's 16 states (Bundesländer) shipped by Natural Earth (ISO 3166-2 codes DE-BW
 * Baden-Württemberg … DE-TH Thuringia). The source already ships one feature per state with
 * current ISO codes.
 */
export const GERMANY_REGION_COUNT = 16;

/** Covers the whole of Germany, from the North Sea and Baltic coasts to the Alps. */
export const GERMANY_MAP_FRAME = { west: 5.4, south: 47.0, east: 15.5, north: 55.4 } as const;
