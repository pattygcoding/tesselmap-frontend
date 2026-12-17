/**
 * Chile's 16 regions, from Arica y Parinacota in the north to Magallanes in the south.
 * Region ids are ISO 3166-2 codes (CL-AN Antofagasta … CL-VS Valparaíso).
 */
export const CHILE_REGION_COUNT = 16;

/**
 * Covers mainland Chile from the Peruvian border to Cape Horn. The Pacific islands that
 * belong to the Valparaíso region (Easter Island, Salas y Gómez, Juan Fernández, and the
 * Desventuradas) sit far west of the mainland and are clipped out, as on most Chile maps.
 */
export const CHILE_MAP_FRAME = { west: -76, south: -56.5, east: -66, north: -17 } as const;
