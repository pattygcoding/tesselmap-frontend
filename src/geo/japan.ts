/**
 * Japan's 47 prefectures (1 to, 1 do, 2 fu, 43 ken). Region ids are ISO 3166-2 numeric
 * codes (JP-01 Hokkaido … JP-47 Okinawa).
 */
export const JAPAN_REGION_COUNT = 47;

/**
 * Covers the four main islands plus Okinawa and the Ogasawara chain. The uninhabited
 * Minamitorishima islet sits at 154°E and is clipped out, as on most Japan maps.
 */
export const JAPAN_MAP_FRAME = { west: 122, south: 24, east: 146.5, north: 46 } as const;
