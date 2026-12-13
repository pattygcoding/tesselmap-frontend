import type { FeatureCollection, Geometry } from 'geojson';
import type { SubdivisionFeatureProperties } from './useWorldGeometry';

/** Canada's 10 provinces and 3 territories. */
export const CANADA_REGION_COUNT = 13;

/**
 * Extracts Canada's provinces and territories from the world subdivision topology.
 * Returns null until the topology is loaded.
 */
export function buildCanadaFeatureCollection(
  subdivisionsFc: FeatureCollection<Geometry, SubdivisionFeatureProperties> | null,
): FeatureCollection<Geometry, SubdivisionFeatureProperties> | null {
  if (!subdivisionsFc) return null;
  const canada = subdivisionsFc.features.filter(
    (feature) => feature.properties.parentIso3 === 'CAN',
  );
  if (canada.length === 0) return null;
  return {
    type: 'FeatureCollection',
    features: canada,
  };
}

/**
 * Lon/lat frame the Canada projection fits to: the Pacific coast to the Atlantic, from
 * Point Pelee (41.7°N) up through the Arctic archipelago to Alert (82.5°N).
 */
export const CANADA_MAP_FRAME = {
  west: -141,
  south: 41,
  east: -52,
  north: 84,
} as const;
