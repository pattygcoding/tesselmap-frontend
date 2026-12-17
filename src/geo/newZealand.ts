/**
 * New Zealand's 16 regions on the North and South Islands, shipped by Natural Earth with
 * their current ISO 3166-2 letter codes (`NZ-AUK` Auckland … `NZ-WTC` West Coast). The
 * Chatham Islands Territory and the outlying island groups are outside the map frame.
 */
export const NEW_ZEALAND_REGION_COUNT = 16;

/** Covers the North and South Islands, from Northland in the north to Stewart Island in the south. */
export const NEW_ZEALAND_MAP_FRAME = { west: 166.0, south: -47.8, east: 179.0, north: -34.0 } as const;
