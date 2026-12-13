import type { Feature, Geometry, Polygon } from 'geojson';
import type { CountryFeatureProperties } from './useWorldGeometry';

export interface LonLatBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

function polygonBounds(polygon: Polygon): LonLatBounds | null {
  let west = Number.POSITIVE_INFINITY;
  let south = Number.POSITIVE_INFINITY;
  let east = Number.NEGATIVE_INFINITY;
  let north = Number.NEGATIVE_INFINITY;
  for (const ring of polygon.coordinates) {
    for (const [longitude, latitude] of ring) {
      west = Math.min(west, longitude);
      east = Math.max(east, longitude);
      south = Math.min(south, latitude);
      north = Math.max(north, latitude);
    }
  }
  return Number.isFinite(west) && Number.isFinite(north) ? { west, south, east, north } : null;
}

/**
 * Extracts the polygons of one overseas territory from a parent country's multi-polygon and
 * relabels them with their real ISO-3 code and display name. The bundled topology folds
 * several French and Dutch overseas territories into their parent country's geometry, so
 * regional maps need this split to paint them independently.
 */
export function extractOverseasFeature(
  feature: Feature<Geometry, CountryFeatureProperties>,
  bounds: LonLatBounds,
  iso3: string,
  name: string,
): Feature<Geometry, CountryFeatureProperties> | null {
  const polygons: Polygon[] =
    feature.geometry.type === 'Polygon'
      ? [feature.geometry]
      : feature.geometry.type === 'MultiPolygon'
        ? feature.geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }))
        : [];
  const selected = polygons.filter((polygon) => {
    const polygonBox = polygonBounds(polygon);
    if (!polygonBox) return false;
    const centerLongitude = (polygonBox.west + polygonBox.east) / 2;
    const centerLatitude = (polygonBox.south + polygonBox.north) / 2;
    return (
      centerLongitude >= bounds.west &&
      centerLongitude <= bounds.east &&
      centerLatitude >= bounds.south &&
      centerLatitude <= bounds.north
    );
  });
  if (selected.length === 0) return null;
  const geometry: Geometry =
    selected.length === 1
      ? selected[0]
      : { type: 'MultiPolygon', coordinates: selected.map((polygon) => polygon.coordinates) };
  return {
    type: 'Feature',
    id: iso3,
    properties: { iso3, name },
    geometry,
  };
}
