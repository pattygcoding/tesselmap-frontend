/**
 * Mainland China's 31 provincial-level divisions: 22 provinces, 5 autonomous regions,
 * and 4 municipalities. Taiwan, Hong Kong, and Macau stay separate world-map regions.
 */
export const CHINA_REGION_COUNT = 31;

/**
 * Lon/lat frame the China projection fits to: Xinjiang to the Pacific coast, from
 * Hainan in the south to Heilongjiang in the north.
 */
export const CHINA_MAP_FRAME = {
  west: 73,
  south: 18,
  east: 135,
  north: 54,
} as const;
