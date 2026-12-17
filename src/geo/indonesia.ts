/**
 * Indonesia's 33 provinces shipped by Natural Earth (ISO 3166-2 codes ID-AC Aceh … ID-YO
 * Yogyakarta). The boundary source predates North Kalimantan (still inside East Kalimantan's
 * polygon) and the four Papua provinces created in 2022 (inside Papua and West Papua).
 */
export const INDONESIA_REGION_COUNT = 33;

/** Covers the whole archipelago, from Sabang and Sumatra to Merauke in Papua. */
export const INDONESIA_MAP_FRAME = { west: 94.5, south: -11.5, east: 141.5, north: 6.5 } as const;
