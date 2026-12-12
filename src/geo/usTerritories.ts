import { geoMercator, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import type { Feature, Geometry } from 'geojson';
import { US_STATE_COUNT } from '../lib/subdivisions';

export interface UsTerritorySpec {
  /** Two-letter region id used on the US map (USPS / ISO 3166-2). */
  code: string;
  /** ISO-3 id of the feature in the bundled world topology. */
  iso3: string;
  name: string;
}

/** The five inhabited US territories, sorted alphabetically by display name. */
export const US_TERRITORIES: readonly UsTerritorySpec[] = [
  { code: 'AS', iso3: 'ASM', name: 'American Samoa' },
  { code: 'GU', iso3: 'GUM', name: 'Guam' },
  { code: 'MP', iso3: 'MNP', name: 'Northern Mariana Islands' },
  { code: 'PR', iso3: 'PRI', name: 'Puerto Rico' },
  { code: 'VI', iso3: 'VIR', name: 'U.S. Virgin Islands' },
];

export const US_TERRITORY_COUNT = US_TERRITORIES.length;

export const US_TERRITORY_ISO3: ReadonlySet<string> = new Set(
  US_TERRITORIES.map((territory) => territory.iso3),
);

/** Height of the inset band reserved below the states when territories are shown. */
export const US_TERRITORY_BAND_HEIGHT = 170;

/** Region count for the US map: 50 states, plus five territories when enabled. */
export function usRegionCount(includeTerritories: boolean): number {
  return US_STATE_COUNT + (includeTerritories ? US_TERRITORY_COUNT : 0);
}

export interface ProjectedUsTerritory {
  code: string;
  name: string;
  d: string;
  frame: { x: number; y: number; width: number; height: number };
}

interface TerritoryFeatureProperties {
  iso3?: string;
  name?: string;
}

const BOX_GAP = 12;
const BOX_INSET = 8;
const NAME_HEIGHT = 22;

/**
 * Projects each territory into its own inset box along the bottom of the map viewBox.
 * Every territory gets its own fitted Mercator projection because they are thousands of
 * kilometres apart; the frames are drawn by the canvas and exports.
 */
export function projectUsTerritories(
  features: readonly Feature<Geometry, TerritoryFeatureProperties>[],
  width: number,
  height: number,
  bandHeight: number,
  margin: number,
): ProjectedUsTerritory[] {
  const bandTop = height - bandHeight;
  const boxTop = bandTop + 6;
  const boxHeight = height - margin - boxTop;
  const boxWidth =
    (width - margin * 2 - BOX_GAP * (US_TERRITORIES.length - 1)) / US_TERRITORIES.length;

  const byIso3 = new Map<string, Feature<Geometry, TerritoryFeatureProperties>>();
  for (const feature of features) {
    const iso3 = String(feature.id ?? feature.properties?.iso3 ?? '');
    if (iso3) byIso3.set(iso3, feature);
  }

  const projected: ProjectedUsTerritory[] = [];
  US_TERRITORIES.forEach((territory, index) => {
    const feature = byIso3.get(territory.iso3);
    if (!feature) return;
    const x = margin + index * (boxWidth + BOX_GAP);
    const shapeTop = boxTop + NAME_HEIGHT + BOX_INSET;
    const shapeBottom = boxTop + boxHeight - BOX_INSET;
    const projection = geoMercator().fitExtent(
      [
        [x + BOX_INSET, shapeTop],
        [x + boxWidth - BOX_INSET, shapeBottom],
      ],
      feature as unknown as GeoPermissibleObjects,
    );
    const d = geoPath(projection)(feature as unknown as GeoPermissibleObjects) ?? '';
    if (!d) return;
    projected.push({
      code: territory.code,
      name: territory.name,
      d,
      frame: { x, y: boxTop, width: boxWidth, height: boxHeight },
    });
  });
  return projected;
}
