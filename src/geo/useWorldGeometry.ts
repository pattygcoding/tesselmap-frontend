import { useEffect, useMemo, useState } from 'react';
import {
  geoAlbersUsa,
  geoEqualEarth,
  geoMercator,
  geoNaturalEarth1,
  geoPath,
  type GeoPermissibleObjects,
  type GeoProjection,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry, Polygon } from 'geojson';
import type { BaseMapId, ProjectionId } from '../lib/contract/mapContract';
import {
  PARENT_ISO3_BY_SUBDIVISION,
  enabledSubdivisionParents,
  type SubdivisionFlags,
} from '../lib/subdivisions';
import type { LabelCandidate } from './labelLayout';
import { MICROSTATES, MICROSTATE_MAP } from './microstates';
import {
  continentForIso3,
  continentForMicrostateGroup,
  type ContinentId,
} from './continents';
import {
  EUROPE_MAP_FRAME,
  EUROPE_MICROSTATE_IDS,
  EUROPE_REGION_IDS,
} from './europe';
import {
  AFRICA_MAP_FRAME,
  AFRICA_MICROSTATE_IDS,
  buildAfricaFeatureCollection,
} from './africa';
import {
  ASIA_MAP_FRAME,
  ASIA_MICROSTATE_IDS,
  buildAsiaFeatureCollection,
} from './asia';
import {
  CARIBBEAN_MAP_FRAME,
  CARIBBEAN_MICROSTATE_IDS,
  buildCaribbeanFeatureCollection,
} from './caribbean';
import {
  NORTH_AMERICA_MAP_FRAME,
  NORTH_AMERICA_MICROSTATE_IDS,
  buildNorthAmericaFeatureCollection,
} from './northAmerica';
import {
  OCEANIA_MAP_ROTATION,
  OCEANIA_MICROSTATE_IDS,
  buildOceaniaFeatureCollection,
} from './oceania';
import {
  SOUTH_AMERICA_MAP_FRAME,
  buildSouthAmericaFeatureCollection,
} from './southAmerica';
import {
  US_TERRITORY_BAND_HEIGHT,
  US_TERRITORY_ISO3,
  projectUsTerritories,
  type ProjectedUsTerritory,
} from './usTerritories';
import { countyMapForBaseMap, isTerritoryBaseMap } from './usCounties';
import { buildUsCanadaFeatureCollection } from './usCanada';
import { t } from '../i18n';

export const MAP_VIEWBOX_WIDTH = 1200;
export const MAP_VIEWBOX_HEIGHT = 640;
export const MAP_PADDING = 20;

export interface CountryFeatureProperties {
  iso3: string;
  name: string;
}

/** Shared fields for the local-region topologies (counties and territory subdivisions). */
export interface LocalRegionFeatureProperties extends CountryFeatureProperties {
  stateCode: string;
}

/** A feature in one of the subdivision topologies; `parentIso3` names the replaced country. */
export interface SubdivisionFeatureProperties extends CountryFeatureProperties {
  parentIso3: string;
}

/** County features carry the two-letter state code they belong to. */
export interface CountyFeatureProperties extends LocalRegionFeatureProperties {
  parentIso3: string;
}

/** Territory subdivisions carry the territory code and their region kind. */
export interface TerritoryFeatureProperties extends LocalRegionFeatureProperties {
  parentIso3: string;
  regionKind: string;
}

export interface ProjectedCountry {
  iso3: string;
  name: string;
  d: string;
  isMicrostate: boolean;
  /** Set on subdivision shapes: ISO-3 of the country this shape replaces. */
  parentIso3?: string;
}

export interface ProjectedMicrostatePin {
  iso3: string;
  name: string;
  x: number;
  y: number;
  regionGroup: string;
}

export interface WorldRegionCatalogItem {
  iso3: string;
  name: string;
  isMicrostate: boolean;
  regionGroup?: string;
  /** Continent bucket used by the world editor's bulk color controls. */
  continent: ContinentId | null;
}

export interface WorldGeometryBundle {
  countries: ProjectedCountry[];
  /** Subdivision polygons for every "break up" flag that is enabled and loaded. */
  subdivisions: ProjectedCountry[];
  microstatePins: ProjectedMicrostatePin[];
  /** US map only: the five territory inset boxes. */
  territories: ProjectedUsTerritory[];
  /** Candidate label anchors; collision placement happens at render time per zoom level. */
  labelCandidates: LabelCandidate[];
  catalog: WorldRegionCatalogItem[];
  nameByIso3: Map<string, string>;
}

type WorldTopology = Topology<{
  countries: GeometryCollection<CountryFeatureProperties>;
}>;

type UsStatesTopology = Topology<{
  states: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type SubdivisionsTopology = Topology<{
  subdivisions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type UsCountiesTopology = Topology<{
  counties: GeometryCollection<CountyFeatureProperties>;
}>;

type UsTerritoriesTopology = Topology<{
  subdivisions: GeometryCollection<TerritoryFeatureProperties>;
}>;

let cachedFeatureCollection: FeatureCollection<Geometry, CountryFeatureProperties> | null = null;
let inflightPromise: Promise<FeatureCollection<Geometry, CountryFeatureProperties>> | null = null;
let cachedStatesFeatureCollection: FeatureCollection<Geometry, SubdivisionFeatureProperties> | null =
  null;
let statesInflightPromise: Promise<FeatureCollection<Geometry, SubdivisionFeatureProperties>> | null =
  null;
let cachedSubdivisionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let subdivisionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedCountiesFeatureCollection: FeatureCollection<
  Geometry,
  CountyFeatureProperties
> | null = null;
let countiesInflightPromise: Promise<
  FeatureCollection<Geometry, CountyFeatureProperties>
> | null = null;
let cachedTerritoriesFeatureCollection: FeatureCollection<
  Geometry,
  TerritoryFeatureProperties
> | null = null;
let territoriesInflightPromise: Promise<
  FeatureCollection<Geometry, TerritoryFeatureProperties>
> | null = null;

async function loadWorldFeatureCollection() {
  if (cachedFeatureCollection) return cachedFeatureCollection;
  if (!inflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/world-50m-iso3.json`;
    inflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok) throw new Error(t('editor.geometry.topoFailed', { status: res.status }));
        return res.json() as Promise<WorldTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<
          Geometry,
          CountryFeatureProperties
        >;
        cachedFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        inflightPromise = null;
        throw err;
      });
  }
  return inflightPromise;
}

async function loadUsStatesFeatureCollection() {
  if (cachedStatesFeatureCollection) return cachedStatesFeatureCollection;
  if (!statesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/us-states-10m-usps.json`;
    statesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok) throw new Error(t('editor.geometry.statesFailed', { status: res.status }));
        return res.json() as Promise<UsStatesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.states) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedStatesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        statesInflightPromise = null;
        throw err;
      });
  }
  return statesInflightPromise;
}

async function loadSubdivisionsFeatureCollection() {
  if (cachedSubdivisionsFeatureCollection) return cachedSubdivisionsFeatureCollection;
  if (!subdivisionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/subdivisions-50m-iso3166.json`;
    subdivisionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.subdivisionsFailed', { status: res.status }));
        return res.json() as Promise<SubdivisionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.subdivisions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedSubdivisionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        subdivisionsInflightPromise = null;
        throw err;
      });
  }
  return subdivisionsInflightPromise;
}

async function loadUsCountiesFeatureCollection() {
  if (cachedCountiesFeatureCollection) return cachedCountiesFeatureCollection;
  if (!countiesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/us-counties-10m-fips.json`;
    countiesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok) throw new Error(t('editor.geometry.countiesFailed', { status: res.status }));
        return res.json() as Promise<UsCountiesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.counties) as unknown as FeatureCollection<
          Geometry,
          CountyFeatureProperties
        >;
        cachedCountiesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        countiesInflightPromise = null;
        throw err;
      });
  }
  return countiesInflightPromise;
}

async function loadUsTerritoriesFeatureCollection() {
  if (cachedTerritoriesFeatureCollection) return cachedTerritoriesFeatureCollection;
  if (!territoriesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/us-territories-subdivisions.json`;
    territoriesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.territoriesFailed', { status: res.status }));
        return res.json() as Promise<UsTerritoriesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.subdivisions) as unknown as FeatureCollection<
          Geometry,
          TerritoryFeatureProperties
        >;
        cachedTerritoriesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        territoriesInflightPromise = null;
        throw err;
      });
  }
  return territoriesInflightPromise;
}

export interface WorldProjectionOptions {
  /** Fit to this lon/lat frame instead of the feature collection (regional base maps). */
  fitFrame?: { west: number; south: number; east: number; north: number };
  /** Clip projected shapes to the padded viewport so off-frame geography never renders. */
  clipToViewport?: boolean;
  /** Rotate the projection to center regional maps on another meridian (e.g. Oceania at 180°). */
  rotation?: readonly [number, number];
}

function framePolygon(frame: NonNullable<WorldProjectionOptions['fitFrame']>): Polygon {
  return {
    type: 'Polygon',
    coordinates: [
      [
        [frame.west, frame.north],
        [frame.east, frame.north],
        [frame.east, frame.south],
        [frame.west, frame.south],
        [frame.west, frame.north],
      ],
    ],
  };
}

export function createWorldProjection(
  projectionId: ProjectionId,
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
  width = MAP_VIEWBOX_WIDTH,
  height = MAP_VIEWBOX_HEIGHT,
  padding = MAP_PADDING,
  worldProjection = true,
  options: WorldProjectionOptions = {},
): GeoProjection {
  let projection: GeoProjection;
  switch (projectionId) {
    case 'albersUsa':
      projection = geoAlbersUsa();
      break;
    case 'equalEarth':
      projection = geoEqualEarth();
      break;
    case 'mercator':
      projection = geoMercator();
      break;
    case 'naturalEarth1':
    default:
      projection = geoNaturalEarth1();
      break;
  }

  if (options.rotation) {
    projection.rotate([options.rotation[0], options.rotation[1], 0]);
  }
  if (projectionId === 'mercator' && worldProjection) {
    const scale = (width - padding * 2) / (2 * Math.PI);
    projection
      .scale(scale)
      .center([0, 22])
      .translate([width / 2, height / 2 + 24]);
  } else {
    const target = options.fitFrame
      ? (framePolygon(options.fitFrame) as unknown as GeoPermissibleObjects)
      : (fc as unknown as GeoPermissibleObjects);
    projection.fitExtent(
      [
        [padding, padding],
        [width - padding, height - padding],
      ],
      target,
    );
  }
  if (options.clipToViewport) {
    // Clipping keeps a regional frame honest: overseas territory polygons and the Asian
    // part of Russia render nothing, even after panning or zooming.
    projection.clipExtent([
      [padding, padding],
      [width - padding, height - padding],
    ]);
  }
  return projection;
}

/** Centroid and projected area of a feature's largest polygon part; labels land on the main landmass. */
function largestPartCentroid(
  feature: Feature<Geometry>,
  pathGen: ReturnType<typeof geoPath>,
): { x: number; y: number; area: number } | null {
  const geometry = feature.geometry;
  if (!geometry) return null;
  const polygons: Polygon[] =
    geometry.type === 'Polygon'
      ? [geometry]
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }))
        : [];

  let best: { x: number; y: number; area: number } | null = null;
  for (const polygon of polygons) {
    const shapelike = polygon as unknown as GeoPermissibleObjects;
    const area = Math.abs(pathGen.area(shapelike));
    if (best && area <= best.area) continue;
    const [x, y] = pathGen.centroid(shapelike);
    if (Number.isFinite(x) && Number.isFinite(y)) best = { x, y, area };
  }
  return best;
}

export interface ProjectGeometryOptions {
  /** World maps keep a fixed Mercator framing; fitted base maps (US states, Europe) use fitExtent. */
  worldProjection?: boolean;
  /** The US states map has no microstate pins; the world and Europe maps do. */
  includeMicrostates?: boolean;
  /** Restrict microstate pins to these ISO-3 ids; regional maps drop the rest. */
  microstateIds?: ReadonlySet<string>;
  /** Fit the projection to this lon/lat frame instead of the feature bounds. */
  fitFrame?: { west: number; south: number; east: number; north: number };
  /** Clip projected shapes to the padded viewport so off-frame geography never renders. */
  clipToViewport?: boolean;
  /** Rotate the projection to center regional maps on another meridian (e.g. Oceania at 180°). */
  rotation?: readonly [number, number];
}

/** Projection settings shared by the Europe editor and its gallery preview. */
export const EUROPE_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: true,
  microstateIds: EUROPE_MICROSTATE_IDS,
  fitFrame: EUROPE_MAP_FRAME,
  clipToViewport: true,
};

/** South America has no microstates, so the regional map draws only country polygons. */
export const SOUTH_AMERICA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: SOUTH_AMERICA_MAP_FRAME,
  clipToViewport: true,
};

/** North America keeps the Caribbean's small-island callout pins. */
export const NORTH_AMERICA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: true,
  microstateIds: NORTH_AMERICA_MICROSTATE_IDS,
  fitFrame: NORTH_AMERICA_MAP_FRAME,
  clipToViewport: true,
};

/** The Caribbean keeps its small-island callout pins. */
export const CARIBBEAN_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: true,
  microstateIds: CARIBBEAN_MICROSTATE_IDS,
  fitFrame: CARIBBEAN_MAP_FRAME,
  clipToViewport: true,
};

/** Africa keeps the Atlantic and Indian Ocean island-state pins. */
export const AFRICA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: true,
  microstateIds: AFRICA_MICROSTATE_IDS,
  fitFrame: AFRICA_MAP_FRAME,
  clipToViewport: true,
};

/** Asia keeps the Gulf, Southeast Asian, and small-territory pins. */
export const ASIA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: true,
  microstateIds: ASIA_MICROSTATE_IDS,
  fitFrame: ASIA_MAP_FRAME,
  clipToViewport: true,
};

/** Oceania is centered on the 180° meridian so the Pacific islands stay together. */
export const OCEANIA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: true,
  microstateIds: OCEANIA_MICROSTATE_IDS,
  clipToViewport: true,
  rotation: OCEANIA_MAP_ROTATION,
};

/**
 * Frame for the combined US + Canada map. It includes Hawaii, mainland Alaska, and the
 * Canadian Arctic while cropping the far-western Aleutians so Alaska does not flatten the map.
 */
export const US_CANADA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: { west: -170, south: 18, east: -50, north: 84 },
  clipToViewport: true,
};

export function projectWorldGeometry(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
  projectionId: ProjectionId,
  subdivisionsFc?: FeatureCollection<Geometry, SubdivisionFeatureProperties> | null,
  width = MAP_VIEWBOX_WIDTH,
  height = MAP_VIEWBOX_HEIGHT,
  padding = MAP_PADDING,
  options: ProjectGeometryOptions = {},
): WorldGeometryBundle {
  const {
    worldProjection = true,
    includeMicrostates = true,
    microstateIds,
    fitFrame,
    clipToViewport = false,
    rotation,
  } = options;
  const projection = createWorldProjection(
    projectionId,
    fc,
    width,
    height,
    padding,
    worldProjection,
    { fitFrame, clipToViewport, rotation },
  );
  const pathGen = geoPath(projection);

  const countries: ProjectedCountry[] = [];
  const labelCandidates: LabelCandidate[] = [];
  const nameByIso3 = new Map<string, string>();
  const catalogMap = new Map<string, WorldRegionCatalogItem>();

  for (const feat of fc.features as Feature<Geometry, CountryFeatureProperties>[]) {
    const iso3 = String(feat.id ?? feat.properties?.iso3 ?? '');
    const name = feat.properties?.name ?? iso3;
    if (!iso3) continue;
    const d = pathGen(feat as unknown as GeoPermissibleObjects) ?? '';
    if (!d) continue;
    const isMicrostate = MICROSTATE_MAP.has(iso3);
    const parentIso3 = (feat.properties as Partial<SubdivisionFeatureProperties> | null)
      ?.parentIso3;
    const continent =
      continentForIso3(parentIso3 ?? iso3) ??
      continentForMicrostateGroup(MICROSTATE_MAP.get(iso3)?.regionGroup) ??
      (iso3.length === 2 ? 'north-america' : null);
    countries.push({ iso3, name, d, isMicrostate });
    const label = largestPartCentroid(feat, pathGen);
    if (label) labelCandidates.push({ iso3, name, ...label });
    nameByIso3.set(iso3, name);
    catalogMap.set(iso3, {
      iso3,
      name,
      isMicrostate,
      regionGroup: MICROSTATE_MAP.get(iso3)?.regionGroup,
      continent,
    });
  }

  const subdivisions: ProjectedCountry[] = [];
  const subdividedParents = new Set<string>();
  if (subdivisionsFc) {
    for (const feat of subdivisionsFc.features as Feature<
      Geometry,
      SubdivisionFeatureProperties
    >[]) {
      const iso3 = String(feat.id ?? feat.properties?.iso3 ?? '');
      const name = feat.properties?.name ?? iso3;
      const parentIso3 = feat.properties?.parentIso3;
      if (!iso3 || !parentIso3) continue;
      const d = pathGen(feat as unknown as GeoPermissibleObjects) ?? '';
      if (!d) continue;
      subdivisions.push({ iso3, name, d, isMicrostate: false, parentIso3 });
      const label = largestPartCentroid(feat, pathGen);
      if (label) labelCandidates.push({ iso3, name, ...label });
      nameByIso3.set(iso3, name);
      catalogMap.set(iso3, {
        iso3,
        name,
        isMicrostate: false,
        continent: continentForIso3(parentIso3),
      });
      subdividedParents.add(parentIso3);
    }
    // A subdivided country no longer competes with its parts in the region list.
    for (const parentIso3 of subdividedParents) catalogMap.delete(parentIso3);
  }

  const microstatePins: ProjectedMicrostatePin[] = [];
  if (includeMicrostates) {
    for (const ms of MICROSTATES) {
      if (microstateIds && !microstateIds.has(ms.iso3)) continue;
      const pt = projection([ms.lon, ms.lat]);
      if (!pt || Number.isNaN(pt[0]) || Number.isNaN(pt[1])) continue;
      microstatePins.push({
        iso3: ms.iso3,
        name: ms.name,
        x: pt[0],
        y: pt[1],
        regionGroup: ms.regionGroup,
      });
      if (!nameByIso3.has(ms.iso3)) nameByIso3.set(ms.iso3, ms.name);
      if (!catalogMap.has(ms.iso3)) {
        catalogMap.set(ms.iso3, {
          iso3: ms.iso3,
          name: ms.name,
          isMicrostate: true,
          regionGroup: ms.regionGroup,
          continent:
            continentForIso3(ms.iso3) ?? continentForMicrostateGroup(ms.regionGroup),
        });
      }
    }
  }

  const catalog = Array.from(catalogMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  // A subdivided country is labelled by its parts, never by the country name.
  const labels =
    subdividedParents.size > 0
      ? labelCandidates.filter((candidate) => !subdividedParents.has(candidate.iso3))
      : labelCandidates;
  return {
    countries,
    subdivisions,
    microstatePins,
    territories: [],
    labelCandidates: labels,
    catalog,
    nameByIso3,
  };
}

/**
 * US map bundle: the 50 states (Albers USA), plus five territory insets along the bottom
 * band when the territories option is on. The main projection is fitted to the reduced
 * height so the insets never overlap Alaska or Hawaii.
 */
export function projectUsMapGeometry(
  statesFc: FeatureCollection<Geometry, SubdivisionFeatureProperties>,
  worldFc: FeatureCollection<Geometry, CountryFeatureProperties> | null,
  includeTerritories: boolean,
  width = MAP_VIEWBOX_WIDTH,
  height = MAP_VIEWBOX_HEIGHT,
  padding = MAP_PADDING,
): WorldGeometryBundle {
  const bandHeight = includeTerritories ? US_TERRITORY_BAND_HEIGHT : 0;
  const bundle = projectWorldGeometry(
    statesFc,
    'albersUsa',
    null,
    width,
    height - bandHeight,
    padding,
    { worldProjection: false, includeMicrostates: false },
  );
  if (!includeTerritories || !worldFc) return bundle;

  const territoryFeatures = worldFc.features.filter((entry) =>
    US_TERRITORY_ISO3.has(String(entry.id ?? entry.properties?.iso3 ?? '')),
  );
  const territories = projectUsTerritories(
    territoryFeatures,
    width,
    height,
    bandHeight,
    padding,
  );
  for (const territory of territories) {
    bundle.catalog.push({
      iso3: territory.code,
      name: territory.name,
      isMicrostate: false,
      continent: 'north-america',
    });
    bundle.nameByIso3.set(territory.code, territory.name);
  }
  bundle.catalog.sort((a, b) => a.name.localeCompare(b.name));
  return { ...bundle, territories };
}

/**
 * County map bundle: one state's counties fitted to the viewport with the composite US
 * projection, so county maps share the visual language of the 50-state map.
 */
export function projectCountyMapGeometry(
  countiesFc: FeatureCollection<Geometry, LocalRegionFeatureProperties>,
  width = MAP_VIEWBOX_WIDTH,
  height = MAP_VIEWBOX_HEIGHT,
  padding = MAP_PADDING,
): WorldGeometryBundle {
  return projectWorldGeometry(
    countiesFc,
    'albersUsa',
    null,
    width,
    height,
    padding,
    { worldProjection: false, includeMicrostates: false },
  );
}

/**
 * Territory map bundle: one territory's subdivisions fitted to the viewport with a
 * regional Mercator projection (Albers USA only covers the 50 states).
 */
export function projectTerritoryMapGeometry(
  subdivisionsFc: FeatureCollection<Geometry, LocalRegionFeatureProperties>,
  width = MAP_VIEWBOX_WIDTH,
  height = MAP_VIEWBOX_HEIGHT,
  padding = MAP_PADDING,
): WorldGeometryBundle {
  return projectWorldGeometry(
    subdivisionsFc,
    'mercator',
    null,
    width,
    height,
    padding,
    { worldProjection: false, includeMicrostates: false },
  );
}

export function useWorldGeometry(
  projectionId: ProjectionId,
  flags: SubdivisionFlags,
  baseMap: BaseMapId = 'world',
  showUsTerritories = false,
) {
  const isUsStates = baseMap === 'us_states';
  const isUsCanada = baseMap === 'us_canada';
  const isEurope = baseMap === 'europe';
  const isSouthAmerica = baseMap === 'south_america';
  const isNorthAmerica = baseMap === 'north_america';
  const isCaribbean = baseMap === 'caribbean';
  const isAfrica = baseMap === 'africa';
  const isAsia = baseMap === 'asia';
  const isOceania = baseMap === 'oceania';
  const countyMap = countyMapForBaseMap(baseMap);
  const isLocalMap = countyMap !== null;
  const isTerritoryMap = isTerritoryBaseMap(baseMap);
  const showUsStates = flags.showUsStates;
  const showCanadaProvinces = flags.showCanadaProvinces;
  const showUkNations = flags.showUkNations;
  const showAustraliaStates = flags.showAustraliaStates;
  // Europe reuses the world topology, filtered down to European regions. The US map needs
  // it too when the five territories are shown. Local maps only need their own topology.
  const needsWorld = (!isUsStates && !isUsCanada && !isLocalMap) || showUsTerritories;
  const needsUsStates = isUsStates || isUsCanada || (baseMap === 'world' && showUsStates);
  // The Europe map can split the UK; the other break-up options stay world-only.
  const needsSubdivisions =
    baseMap === 'world'
      ? showCanadaProvinces || showUkNations || showAustraliaStates
      : isEurope
        ? showUkNations
        : isUsCanada;

  const [fc, setFc] = useState<FeatureCollection<Geometry, CountryFeatureProperties> | null>(
    cachedFeatureCollection,
  );
  const [statesFc, setStatesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedStatesFeatureCollection);
  const [subdivisionsFc, setSubdivisionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedSubdivisionsFeatureCollection);
  const [countiesFc, setCountiesFc] = useState<
    FeatureCollection<Geometry, CountyFeatureProperties> | null
  >(cachedCountiesFeatureCollection);
  const [territoriesFc, setTerritoriesFc] = useState<
    FeatureCollection<Geometry, TerritoryFeatureProperties> | null
  >(cachedTerritoriesFeatureCollection);
  const [error, setError] = useState<string | null>(null);
  const [statesError, setStatesError] = useState<string | null>(null);
  const [subdivisionsError, setSubdivisionsError] = useState<string | null>(null);
  const [countiesError, setCountiesError] = useState<string | null>(null);
  const [territoriesError, setTerritoriesError] = useState<string | null>(null);
  const [statesUnavailable, setStatesUnavailable] = useState(false);
  const [subdivisionsUnavailable, setSubdivisionsUnavailable] = useState(false);
  const [countiesUnavailable, setCountiesUnavailable] = useState(false);
  const [territoriesUnavailable, setTerritoriesUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    if (!needsWorld || fc) return;
    loadWorldFeatureCollection()
      .then((loaded) => {
        if (active) setFc(loaded);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : t('editor.geometry.loadFailed'));
      });
    return () => {
      active = false;
    };
  }, [needsWorld, fc]);

  useEffect(() => {
    let active = true;
    if (!needsUsStates || statesFc || statesUnavailable) return;
    loadUsStatesFeatureCollection()
      .then((loaded) => {
        if (active) setStatesFc(loaded);
      })
      .catch((err: unknown) => {
        // A missing state topology falls back to the USA polygon on world maps; on the
        // US-only map it is a hard error because there is nothing else to draw.
        if (active) {
          setStatesUnavailable(true);
          if (isUsStates || isUsCanada) {
            setStatesError(
              err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
            );
          }
        }
      });
    return () => {
      active = false;
    };
  }, [needsUsStates, statesFc, statesUnavailable, isUsStates, isUsCanada]);

  useEffect(() => {
    let active = true;
    if (!needsSubdivisions || subdivisionsFc || subdivisionsUnavailable) return;
    loadSubdivisionsFeatureCollection()
      .then((loaded) => {
        if (active) setSubdivisionsFc(loaded);
      })
      .catch((err: unknown) => {
        // Missing subdivision shapes fall back to the whole-country polygons, except on the
        // US + Canada map where there is nothing else to draw for Canada.
        if (active) {
          setSubdivisionsUnavailable(true);
          if (isUsCanada) {
            setSubdivisionsError(
              err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
            );
          }
        }
      });
    return () => {
      active = false;
    };
  }, [needsSubdivisions, subdivisionsFc, subdivisionsUnavailable, isUsCanada]);

  useEffect(() => {
    let active = true;
    if (!isLocalMap || isTerritoryMap || countiesFc || countiesUnavailable) return;
    loadUsCountiesFeatureCollection()
      .then((loaded) => {
        if (active) setCountiesFc(loaded);
      })
      .catch((err: unknown) => {
        // A local map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setCountiesUnavailable(true);
          setCountiesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isLocalMap, isTerritoryMap, countiesFc, countiesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isTerritoryMap || territoriesFc || territoriesUnavailable) return;
    loadUsTerritoriesFeatureCollection()
      .then((loaded) => {
        if (active) setTerritoriesFc(loaded);
      })
      .catch((err: unknown) => {
        if (active) {
          setTerritoriesUnavailable(true);
          setTerritoriesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isTerritoryMap, territoriesFc, territoriesUnavailable]);

  const activeParents = useMemo(
    () =>
      isEurope
        ? new Set(showUkNations ? [PARENT_ISO3_BY_SUBDIVISION.showUkNations] : [])
        : new Set(enabledSubdivisionParents(flags)),
    // Flags are plain booleans; depend on each so an inline object does not defeat memoization.
    [isEurope, showUsStates, showCanadaProvinces, showUkNations, showAustraliaStates],
  );

  const subdivisionFeatures = useMemo(() => {
    if (baseMap !== 'world' && !isEurope) return null;
    const features: Feature<Geometry, SubdivisionFeatureProperties>[] = [];
    for (const source of [statesFc, subdivisionsFc]) {
      if (!source) continue;
      for (const feature of source.features) {
        if (activeParents.has(feature.properties.parentIso3)) features.push(feature);
      }
    }
    if (features.length === 0) return null;
    return {
      type: 'FeatureCollection',
      features,
    } satisfies FeatureCollection<Geometry, SubdivisionFeatureProperties>;
  }, [baseMap, isEurope, statesFc, subdivisionsFc, activeParents]);

  const europeFc = useMemo(() => {
    if (!isEurope || !fc) return null;
    return {
      type: 'FeatureCollection',
      features: fc.features.filter((feature) =>
        EUROPE_REGION_IDS.has(String(feature.id ?? feature.properties?.iso3 ?? '')),
      ),
    } satisfies FeatureCollection<Geometry, CountryFeatureProperties>;
  }, [isEurope, fc]);

  const southAmericaFc = useMemo(() => {
    if (!isSouthAmerica || !fc) return null;
    return buildSouthAmericaFeatureCollection(fc);
  }, [isSouthAmerica, fc]);

  const northAmericaFc = useMemo(() => {
    if (!isNorthAmerica || !fc) return null;
    return buildNorthAmericaFeatureCollection(fc);
  }, [isNorthAmerica, fc]);

  const caribbeanFc = useMemo(() => {
    if (!isCaribbean || !fc) return null;
    return buildCaribbeanFeatureCollection(fc);
  }, [isCaribbean, fc]);

  const africaFc = useMemo(() => {
    if (!isAfrica || !fc) return null;
    return buildAfricaFeatureCollection(fc);
  }, [isAfrica, fc]);

  const asiaFc = useMemo(() => {
    if (!isAsia || !fc) return null;
    return buildAsiaFeatureCollection(fc);
  }, [isAsia, fc]);

  const oceaniaFc = useMemo(() => {
    if (!isOceania || !fc) return null;
    return buildOceaniaFeatureCollection(fc);
  }, [isOceania, fc]);

  const usCanadaFc = useMemo(() => {
    if (!isUsCanada) return null;
    return buildUsCanadaFeatureCollection(statesFc, subdivisionsFc);
  }, [isUsCanada, statesFc, subdivisionsFc]);

  const localFeatures = useMemo(() => {
    const stateCode = countyMap?.stateCode ?? null;
    const source = isTerritoryMap ? territoriesFc : countiesFc;
    if (!stateCode || !source) return null;
    const features: Feature<Geometry, LocalRegionFeatureProperties>[] = [];
    for (const feature of source.features) {
      if (feature.properties.stateCode === stateCode) features.push(feature);
    }
    if (features.length === 0) return null;
    return {
      type: 'FeatureCollection',
      features,
    } satisfies FeatureCollection<Geometry, LocalRegionFeatureProperties>;
  }, [countyMap, isTerritoryMap, countiesFc, territoriesFc]);

  const geometry = useMemo(() => {
    if (isLocalMap) {
      if (!localFeatures) return null;
      return isTerritoryMap
        ? projectTerritoryMapGeometry(localFeatures)
        : projectCountyMapGeometry(localFeatures);
    }
    if (isUsStates) {
      return statesFc ? projectUsMapGeometry(statesFc, fc, showUsTerritories) : null;
    }
    if (isUsCanada) {
      return usCanadaFc
        ? projectWorldGeometry(
            usCanadaFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            US_CANADA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isEurope) {
      return europeFc
        ? projectWorldGeometry(
            europeFc,
            projectionId,
            subdivisionFeatures,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            EUROPE_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isSouthAmerica) {
      return southAmericaFc
        ? projectWorldGeometry(
            southAmericaFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            SOUTH_AMERICA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isNorthAmerica) {
      return northAmericaFc
        ? projectWorldGeometry(
            northAmericaFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            NORTH_AMERICA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isCaribbean) {
      return caribbeanFc
        ? projectWorldGeometry(
            caribbeanFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            CARIBBEAN_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isAfrica) {
      return africaFc
        ? projectWorldGeometry(
            africaFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            AFRICA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isAsia) {
      return asiaFc
        ? projectWorldGeometry(
            asiaFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            ASIA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isOceania) {
      return oceaniaFc
        ? projectWorldGeometry(
            oceaniaFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            OCEANIA_PROJECT_OPTIONS,
          )
        : null;
    }
    return fc ? projectWorldGeometry(fc, projectionId, subdivisionFeatures) : null;
  }, [
    isLocalMap,
    isTerritoryMap,
    isUsStates,
    isUsCanada,
    isEurope,
    isSouthAmerica,
    isNorthAmerica,
    isCaribbean,
    isAfrica,
    isAsia,
    isOceania,
    showUsTerritories,
    localFeatures,
    europeFc,
    southAmericaFc,
    northAmericaFc,
    caribbeanFc,
    africaFc,
    asiaFc,
    oceaniaFc,
    usCanadaFc,
    statesFc,
    fc,
    projectionId,
    subdivisionFeatures,
  ]);

  const loading = isLocalMap
    ? isTerritoryMap
      ? !localFeatures && !territoriesUnavailable
      : !localFeatures && !countiesUnavailable
    : isUsStates
      ? (!statesFc && !statesUnavailable) || (showUsTerritories && !fc && !error)
      : isUsCanada
        ? (!statesFc && !statesUnavailable) ||
          (!subdivisionsFc && !subdivisionsUnavailable)
        : !geometry ||
          (needsUsStates && !statesFc && !statesUnavailable) ||
          (needsSubdivisions && !subdivisionsFc && !subdivisionsUnavailable);
  return {
    geometry,
    featureCollection: isUsStates || isUsCanada || isLocalMap ? null : fc,
    loading,
    error: isLocalMap
      ? isTerritoryMap
        ? territoriesError
        : countiesError
      : isUsStates
        ? statesError
        : isUsCanada
          ? (statesError ?? subdivisionsError ?? error)
          : error,
  };
}
