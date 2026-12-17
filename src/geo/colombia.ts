/**
 * Colombia's 32 departments plus Bogotá D.C. shipped by Natural Earth (ISO 3166-2 codes
 * CO-AMA Amazonas … CO-VID Vichada; Bogotá D.C. is CO-DC). Natural Earth codes Bogotá with
 * the duplicate CO-CUN, which the build maps to CO-DC. The offshore archipelago of San
 * Andrés y Providencia (CO-SAP) is included; the frame covers it.
 */
export const COLOMBIA_REGION_COUNT = 33;

/**
 * Covers the mainland plus the offshore San Andrés y Providencia archipelago to the
 * northwest.
 */
export const COLOMBIA_MAP_FRAME = { west: -82.1, south: -4.5, east: -66.6, north: 13.9 } as const;
