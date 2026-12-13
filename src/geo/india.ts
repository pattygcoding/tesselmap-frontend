/** India's 28 states plus 8 union territories. */
export const INDIA_REGION_COUNT = 36;

/**
 * Lon/lat frame the India projection fits to: Gujarat and Rajasthan to the northeast
 * frontier, from the Nicobar Islands up to Ladakh.
 */
export const INDIA_MAP_FRAME = {
  west: 67,
  south: 6,
  east: 98,
  north: 36,
} as const;
