/**
 * Kyrgyzstan's 8 first-level divisions — the 7 regions (Batken, Chuy, Issyk-Kul,
 * Jalal-Abad, Naryn, Osh, Talas) plus the city of Bishkek — shipped by Natural Earth
 * (ISO 3166-2 codes). The city of Osh (`KG-GO`) has no separate feature in the source;
 * its area is part of Osh region (`KG-O`).
 */
export const KYRGYZSTAN_REGION_COUNT = 8;

/** Covers the whole of Kyrgyzstan, from Batken's western tip to the Issyk-Kul shore. */
export const KYRGYZSTAN_MAP_FRAME = { west: 68.9, south: 38.8, east: 80.6, north: 43.6 } as const;
