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
import { enabledSubdivisionParents, type SubdivisionFlags } from '../lib/subdivisions';
import type { LabelCandidate } from './labelLayout';
import { MICROSTATES, MICROSTATE_MAP } from './microstates';
import { t } from '../i18n';

export const MAP_VIEWBOX_WIDTH = 1200;
export const MAP_VIEWBOX_HEIGHT = 640;
export const MAP_PADDING = 20;

export interface CountryFeatureProperties {
  iso3: string;
  name: string;
}

/** A feature in one of the subdivision topologies; `parentIso3` names the replaced country. */
export interface SubdivisionFeatureProperties extends CountryFeatureProperties {
  parentIso3: string;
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
}

export interface WorldGeometryBundle {
  countries: ProjectedCountry[];
  /** Subdivision polygons for every "break up" flag that is enabled and loaded. */
  subdivisions: ProjectedCountry[];
  microstatePins: ProjectedMicrostatePin[];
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

export function createWorldProjection(
  projectionId: ProjectionId,
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
  width = MAP_VIEWBOX_WIDTH,
  height = MAP_VIEWBOX_HEIGHT,
  padding = MAP_PADDING,
  worldProjection = true,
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

  if (projectionId === 'mercator' && worldProjection) {
    const scale = (width - padding * 2) / (2 * Math.PI);
    projection
      .scale(scale)
      .center([0, 22])
      .translate([width / 2, height / 2 + 24]);
  } else {
    projection.fitExtent(
      [
        [padding, padding],
        [width - padding, height - padding],
      ],
      fc as unknown as GeoPermissibleObjects,
    );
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
  /** World maps keep a fixed Mercator framing; fitted base maps (US states) use fitExtent. */
  worldProjection?: boolean;
  /** The US states map has no microstate pins; the world map does. */
  includeMicrostates?: boolean;
}

export function projectWorldGeometry(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
  projectionId: ProjectionId,
  subdivisionsFc?: FeatureCollection<Geometry, SubdivisionFeatureProperties> | null,
  width = MAP_VIEWBOX_WIDTH,
  height = MAP_VIEWBOX_HEIGHT,
  padding = MAP_PADDING,
  options: ProjectGeometryOptions = {},
): WorldGeometryBundle {
  const { worldProjection = true, includeMicrostates = true } = options;
  const projection = createWorldProjection(
    projectionId,
    fc,
    width,
    height,
    padding,
    worldProjection,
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
    countries.push({ iso3, name, d, isMicrostate });
    const label = largestPartCentroid(feat, pathGen);
    if (label) labelCandidates.push({ iso3, name, ...label });
    nameByIso3.set(iso3, name);
    catalogMap.set(iso3, {
      iso3,
      name,
      isMicrostate,
      regionGroup: MICROSTATE_MAP.get(iso3)?.regionGroup,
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
      catalogMap.set(iso3, { iso3, name, isMicrostate: false });
      subdividedParents.add(parentIso3);
    }
    // A subdivided country no longer competes with its parts in the region list.
    for (const parentIso3 of subdividedParents) catalogMap.delete(parentIso3);
  }

  const microstatePins: ProjectedMicrostatePin[] = [];
  if (includeMicrostates) {
    for (const ms of MICROSTATES) {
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
    labelCandidates: labels,
    catalog,
    nameByIso3,
  };
}

export function useWorldGeometry(
  projectionId: ProjectionId,
  flags: SubdivisionFlags,
  baseMap: BaseMapId = 'world',
) {
  const isUsStates = baseMap === 'us_states';
  const showUsStates = flags.showUsStates;
  const showCanadaProvinces = flags.showCanadaProvinces;
  const showUkNations = flags.showUkNations;
  const showAustraliaStates = flags.showAustraliaStates;
  const needsWorld = !isUsStates;
  const needsUsStates = isUsStates || showUsStates;
  const needsSubdivisions =
    !isUsStates && (showCanadaProvinces || showUkNations || showAustraliaStates);

  const [fc, setFc] = useState<FeatureCollection<Geometry, CountryFeatureProperties> | null>(
    cachedFeatureCollection,
  );
  const [statesFc, setStatesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedStatesFeatureCollection);
  const [subdivisionsFc, setSubdivisionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedSubdivisionsFeatureCollection);
  const [error, setError] = useState<string | null>(null);
  const [statesError, setStatesError] = useState<string | null>(null);
  const [statesUnavailable, setStatesUnavailable] = useState(false);
  const [subdivisionsUnavailable, setSubdivisionsUnavailable] = useState(false);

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
          if (isUsStates) {
            setStatesError(
              err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
            );
          }
        }
      });
    return () => {
      active = false;
    };
  }, [needsUsStates, statesFc, statesUnavailable, isUsStates]);

  useEffect(() => {
    let active = true;
    if (!needsSubdivisions || subdivisionsFc || subdivisionsUnavailable) return;
    loadSubdivisionsFeatureCollection()
      .then((loaded) => {
        if (active) setSubdivisionsFc(loaded);
      })
      .catch(() => {
        // Missing subdivision shapes fall back to the whole-country polygons.
        if (active) setSubdivisionsUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, [needsSubdivisions, subdivisionsFc, subdivisionsUnavailable]);

  const activeParents = useMemo(
    () => new Set(enabledSubdivisionParents(flags)),
    // Flags are plain booleans; depend on each so an inline object does not defeat memoization.
    [showUsStates, showCanadaProvinces, showUkNations, showAustraliaStates],
  );

  const subdivisionFeatures = useMemo(() => {
    if (isUsStates) return null;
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
  }, [isUsStates, statesFc, subdivisionsFc, activeParents]);

  const geometry = useMemo(() => {
    if (isUsStates) {
      return statesFc
        ? projectWorldGeometry(
            statesFc,
            'albersUsa',
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            { worldProjection: false, includeMicrostates: false },
          )
        : null;
    }
    return fc ? projectWorldGeometry(fc, projectionId, subdivisionFeatures) : null;
  }, [isUsStates, statesFc, fc, projectionId, subdivisionFeatures]);

  const loading = isUsStates
    ? !statesFc && !statesUnavailable
    : !geometry ||
      (needsUsStates && !statesFc && !statesUnavailable) ||
      (needsSubdivisions && !subdivisionsFc && !subdivisionsUnavailable);
  return {
    geometry,
    featureCollection: isUsStates ? null : fc,
    loading,
    error: isUsStates ? statesError : error,
  };
}
