/** Mexico's 31 states plus Mexico City. */
export const MEXICO_REGION_COUNT = 32;

/**
 * Lon/lat frame the Mexico projection fits to: Baja California and the Pacific to the
 * Gulf coast, from Chiapas in the south to the US border in the north.
 */
export const MEXICO_MAP_FRAME = {
  west: -119,
  south: 14,
  east: -86,
  north: 33,
} as const;
