/** Brazil's 26 states plus the Federal District. */
export const BRAZIL_REGION_COUNT = 27;

/**
 * Lon/lat frame the Brazil projection fits to: Acre and the western Amazon to the
 * Atlantic coast, from Chuí in the south to Monte Caburaí in the north.
 */
export const BRAZIL_MAP_FRAME = {
  west: -74,
  south: -34,
  east: -34,
  north: 6,
} as const;
