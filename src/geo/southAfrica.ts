/**
 * South Africa's 9 provinces. Region ids are the current ISO 3166-2 codes
 * (ZA-EC … ZA-WC); Natural Earth's retired ZA-NL and ZA-GT are corrected at build time.
 */
export const SOUTH_AFRICA_REGION_COUNT = 9;

/**
 * Covers the mainland provinces. The uninhabited Prince Edward Islands (46.9°S, part of
 * the Western Cape) sit far south of the frame and are clipped out.
 */
export const SOUTH_AFRICA_MAP_FRAME = {
  west: 16,
  south: -35.5,
  east: 33.5,
  north: -21.5,
} as const;
