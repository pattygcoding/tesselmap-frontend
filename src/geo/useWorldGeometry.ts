import { useEffect, useMemo, useState } from 'react';
import {
  geoEqualEarth,
  geoMercator,
  geoNaturalEarth1,
  geoPath,
  type GeoPermissibleObjects,
  type GeoProjection,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { ProjectionId } from '../lib/contract/mapContract';
import { MICROSTATES, MICROSTATE_MAP } from './microstates';
import { t } from '../i18n';

export const MAP_VIEWBOX_WIDTH = 1200;
export const MAP_VIEWBOX_HEIGHT = 640;
const MAP_PADDING = 20;

export interface CountryFeatureProperties {
  iso3: string;
  name: string;
}

export interface ProjectedCountry {
  iso3: string;
  name: string;
  d: string;
  isMicrostate: boolean;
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
  /** US state polygons, present only when `includeUsStates` is enabled and loaded. */
  states: ProjectedCountry[];
  microstatePins: ProjectedMicrostatePin[];
  catalog: WorldRegionCatalogItem[];
  nameByIso3: Map<string, string>;
}

type WorldTopology = Topology<{
  countries: GeometryCollection<CountryFeatureProperties>;
}>;

type UsStatesTopology = Topology<{
  states: GeometryCollection<CountryFeatureProperties>;
}>;

let cachedFeatureCollection: FeatureCollection<Geometry, CountryFeatureProperties> | null = null;
let inflightPromise: Promise<FeatureCollection<Geometry, CountryFeatureProperties>> | null = null;
let cachedStatesFeatureCollection: FeatureCollection<Geometry, CountryFeatureProperties> | null = null;
let statesInflightPromise: Promise<FeatureCollection<Geometry, CountryFeatureProperties>> | null =
  null;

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
          CountryFeatureProperties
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

export function createWorldProjection(
  projectionId: ProjectionId,
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
  width = MAP_VIEWBOX_WIDTH,
  height = MAP_VIEWBOX_HEIGHT,
  padding = MAP_PADDING,
): GeoProjection {
  let projection: GeoProjection;
  switch (projectionId) {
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

  if (projectionId === 'mercator') {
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

export function projectWorldGeometry(
  fc: FeatureCollection<Geometry, CountryFeatureProperties>,
  projectionId: ProjectionId,
  statesFc?: FeatureCollection<Geometry, CountryFeatureProperties> | null,
  width = MAP_VIEWBOX_WIDTH,
  height = MAP_VIEWBOX_HEIGHT,
  padding = MAP_PADDING,
): WorldGeometryBundle {
  const projection = createWorldProjection(projectionId, fc, width, height, padding);
  const pathGen = geoPath(projection);

  const countries: ProjectedCountry[] = [];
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
    nameByIso3.set(iso3, name);
    catalogMap.set(iso3, {
      iso3,
      name,
      isMicrostate,
      regionGroup: MICROSTATE_MAP.get(iso3)?.regionGroup,
    });
  }

  const states: ProjectedCountry[] = [];
  if (statesFc) {
    for (const feat of statesFc.features as Feature<Geometry, CountryFeatureProperties>[]) {
      const iso3 = String(feat.id ?? feat.properties?.iso3 ?? '');
      const name = feat.properties?.name ?? iso3;
      if (!iso3) continue;
      const d = pathGen(feat as unknown as GeoPermissibleObjects) ?? '';
      if (!d) continue;
      states.push({ iso3, name, d, isMicrostate: false });
      nameByIso3.set(iso3, name);
      catalogMap.set(iso3, { iso3, name, isMicrostate: false });
    }
    // States replace the country shape, so the USA entry must not compete with them in the list.
    if (states.length > 0) catalogMap.delete('USA');
  }

  const microstatePins: ProjectedMicrostatePin[] = [];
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

  const catalog = Array.from(catalogMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  return { countries, states, microstatePins, catalog, nameByIso3 };
}

export function useWorldGeometry(projectionId: ProjectionId, includeUsStates = false) {
  const [fc, setFc] = useState<FeatureCollection<Geometry, CountryFeatureProperties> | null>(
    cachedFeatureCollection,
  );
  const [statesFc, setStatesFc] = useState<
    FeatureCollection<Geometry, CountryFeatureProperties> | null
  >(cachedStatesFeatureCollection);
  const [error, setError] = useState<string | null>(null);
  const [statesUnavailable, setStatesUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    if (fc) return;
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
  }, [fc]);

  useEffect(() => {
    let active = true;
    if (!includeUsStates || statesFc || statesUnavailable) return;
    loadUsStatesFeatureCollection()
      .then((loaded) => {
        if (active) setStatesFc(loaded);
      })
      .catch(() => {
        // A missing state topology must not break the world map; the USA polygon is used instead.
        if (active) setStatesUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, [includeUsStates, statesFc, statesUnavailable]);

  const geometry = useMemo(
    () => (fc ? projectWorldGeometry(fc, projectionId, includeUsStates ? statesFc : null) : null),
    [fc, statesFc, projectionId, includeUsStates],
  );

  const loading = !geometry || (includeUsStates && !statesFc && !statesUnavailable);
  return { geometry, featureCollection: fc, loading, error };
}
