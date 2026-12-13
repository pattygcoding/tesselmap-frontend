import type { FeatureCollection, Geometry } from 'geojson';
import type { SubdivisionFeatureProperties } from './useWorldGeometry';

/** Australia's 6 states and 2 mainland territories. */
export const AUSTRALIA_REGION_COUNT = 8;

/**
 * Extracts Australia's states and territories from the shared subdivision topology.
 * Returns null until that topology is loaded.
 */
export function buildAustraliaFeatureCollection(
  subdivisionsFc: FeatureCollection<Geometry, SubdivisionFeatureProperties> | null,
): FeatureCollection<Geometry, SubdivisionFeatureProperties> | null {
  if (!subdivisionsFc) return null;
  const australia = subdivisionsFc.features.filter(
    (feature) => feature.properties.parentIso3 === 'AUS',
  );
  if (australia.length === 0) return null;
  return {
    type: 'FeatureCollection',
    features: australia,
  };
}

/**
 * Lon/lat frame the Australia projection fits to: Western Australia to the Pacific
 * coast, from Cape York down to Tasmania.
 */
export const AUSTRALIA_MAP_FRAME = {
  west: 112,
  south: -44,
  east: 154,
  north: -10,
} as const;
