/** Argentina's 23 provinces plus the Autonomous City of Buenos Aires. */
export const ARGENTINA_REGION_COUNT = 24;

/**
 * Lon/lat frame the Argentina projection fits to: the Andes to the Atlantic, from
 * La Quiaca in the north to Tierra del Fuego in the south.
 */
export const ARGENTINA_MAP_FRAME = {
  west: -74,
  south: -56,
  east: -53,
  north: -21,
} as const;
