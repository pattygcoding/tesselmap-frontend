import type { FeatureCollection, Geometry } from 'geojson';
import type { SubdivisionFeatureProperties } from './useWorldGeometry';

/** The 50 US states plus Canada's 10 provinces and 3 territories. */
export const US_CANADA_REGION_COUNT = 63;

/**
 * Combines the US state polygons with Canada's provinces and territories from the world
 * subdivision topology. Returns null until both sources are loaded.
 */
export function buildUsCanadaFeatureCollection(
  statesFc: FeatureCollection<Geometry, SubdivisionFeatureProperties> | null,
  subdivisionsFc: FeatureCollection<Geometry, SubdivisionFeatureProperties> | null,
): FeatureCollection<Geometry, SubdivisionFeatureProperties> | null {
  if (!statesFc || !subdivisionsFc) return null;
  const canada = subdivisionsFc.features.filter(
    (feature) => feature.properties.parentIso3 === 'CAN',
  );
  if (canada.length === 0) return null;
  return {
    type: 'FeatureCollection',
    features: [...statesFc.features, ...canada],
  };
}
