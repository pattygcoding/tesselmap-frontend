/**
 * Italy's 20 first-level regions: 15 ordinary regions plus 5 autonomous ones
 * (Aosta Valley, Trentino-South Tyrol, Friuli-Venezia Giulia, Sardinia, Sicily).
 * Region ids are ISO 3166-2 numeric codes (IT-21 … IT-88).
 */
export const ITALY_REGION_COUNT = 20;

/** Covers the mainland, Sicily (including Lampedusa), and Sardinia. */
export const ITALY_MAP_FRAME = { west: 6, south: 35, east: 19, north: 48 } as const;
