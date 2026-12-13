import type { FeatureCollection, Geometry } from 'geojson';
import type { SubdivisionFeatureProperties } from './useWorldGeometry';

/** The United Kingdom's four constituent countries. */
export const UK_REGION_COUNT = 4;

/**
 * Extracts England, Scotland, Wales, and Northern Ireland from the shared subdivision
 * topology. Returns null until that topology is loaded.
 */
export function buildUkFeatureCollection(
  subdivisionsFc: FeatureCollection<Geometry, SubdivisionFeatureProperties> | null,
): FeatureCollection<Geometry, SubdivisionFeatureProperties> | null {
  if (!subdivisionsFc) return null;
  const uk = subdivisionsFc.features.filter(
    (feature) => feature.properties.parentIso3 === 'GBR',
  );
  if (uk.length === 0) return null;
  return {
    type: 'FeatureCollection',
    features: uk,
  };
}

/**
 * Lon/lat frame the UK projection fits to: St Kilda and Northern Ireland to the
 * North Sea coast, from the Isles of Scilly up to Shetland.
 */
export const UK_MAP_FRAME = {
  west: -9,
  south: 49.5,
  east: 2,
  north: 61,
} as const;
