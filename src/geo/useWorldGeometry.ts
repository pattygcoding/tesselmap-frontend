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
  microstatePins: ProjectedMicrostatePin[];
  catalog: WorldRegionCatalogItem[];
  nameByIso3: Map<string, string>;
}

type WorldTopology = Topology<{
  countries: GeometryCollection<CountryFeatureProperties>;
}>;

let cachedFeatureCollection: FeatureCollection<Geometry, CountryFeatureProperties> | null = null;
let inflightPromise: Promise<FeatureCollection<Geometry, CountryFeatureProperties>> | null = null;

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
  return { countries, microstatePins, catalog, nameByIso3 };
}

export function useWorldGeometry(projectionId: ProjectionId) {
  const [fc, setFc] = useState<FeatureCollection<Geometry, CountryFeatureProperties> | null>(
    cachedFeatureCollection,
  );
  const [error, setError] = useState<string | null>(null);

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

  const geometry = useMemo(
    () => (fc ? projectWorldGeometry(fc, projectionId) : null),
    [fc, projectionId],
  );

  return { geometry, featureCollection: fc, loading: !geometry && !error, error };
}
