/**
 * Egypt's 27 governorates shipped by Natural Earth (ISO 3166-2 codes EG-ALX Alexandria …
 * EG-SUZ Suez). Natural Earth models Luxor Governorate (EG-LX) only as a small enclave
 * around Luxor city inside Qena, rather than the full governorate area.
 */
export const EGYPT_REGION_COUNT = 27;

/** Covers the whole of Egypt, from Matrouh's western border to the Red Sea and Sinai. */
export const EGYPT_MAP_FRAME = { west: 24.5, south: 21.7, east: 37.1, north: 31.9 } as const;
