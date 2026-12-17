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
import type { BaseMapId, ProjectionId, UsHistoryEraId } from '@/lib/contract/mapContract';
import {
  PARENT_ISO3_BY_SUBDIVISION,
  enabledSubdivisionParents,
  type SubdivisionFlags,
} from '@/lib/subdivisions';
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
import { ASIA_FIT_POLYGON, ASIA_MICROSTATE_IDS, buildAsiaFeatureCollection } from './asia';
import {
  MIDDLE_EAST_MAP_FRAME,
  MIDDLE_EAST_MICROSTATE_IDS,
  buildMiddleEastFeatureCollection,
} from './middleEast';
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
import { DEFAULT_US_HISTORY_ERA, isUsHistoryTerritoryId } from './usHistory';
import { buildUsCanadaFeatureCollection } from './usCanada';
import { CANADA_MAP_FRAME, buildCanadaFeatureCollection } from './canada';
import { BRAZIL_MAP_FRAME } from './brazil';
import { ARGENTINA_MAP_FRAME } from './argentina';
import { CHINA_MAP_FRAME } from './china';
import { AUSTRALIA_MAP_FRAME, buildAustraliaFeatureCollection } from './australia';
import { UK_MAP_FRAME, buildUkFeatureCollection } from './uk';
import { MEXICO_MAP_FRAME } from './mexico';
import { INDIA_MAP_FRAME } from './india';
import { RUSSIA_MAP_ROTATION } from './russia';
import { ITALY_MAP_FRAME } from './italy';
import { JAPAN_MAP_FRAME } from './japan';
import { FRANCE_MAP_FRAME } from './france';
import { SPAIN_MAP_FRAME } from './spain';
import { CHILE_MAP_FRAME } from './chile';
import { BAHAMAS_MAP_FRAME } from './bahamas';
import { BANGLADESH_MAP_FRAME } from './bangladesh';
import { COLOMBIA_MAP_FRAME } from './colombia';
import { EGYPT_MAP_FRAME } from './egypt';
import { GERMANY_MAP_FRAME } from './germany';
import { KYRGYZSTAN_MAP_FRAME } from './kyrgyzstan';
import { NETHERLANDS_MAP_FRAME } from './netherlands';
import { NEW_ZEALAND_MAP_FRAME } from './newZealand';
import { NORWAY_MAP_FRAME } from './norway';
import { POLAND_MAP_FRAME } from './poland';
import { NORTH_KOREA_MAP_FRAME } from './northKorea';
import { SWEDEN_MAP_FRAME } from './sweden';
import { TURKEY_MAP_FRAME } from './turkey';
import { PAKISTAN_MAP_FRAME } from './pakistan';
import { SOUTH_KOREA_MAP_FRAME } from './southKorea';
import { UKRAINE_MAP_FRAME } from './ukraine';
import { INDONESIA_MAP_FRAME } from './indonesia';
import { SOUTH_AFRICA_MAP_FRAME } from './southAfrica';
import { t } from '@/i18n';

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

/** US history topology: the 50 base states plus one geometry collection per era. */
type UsHistoryTopology = Topology & {
  objects: {
    states: GeometryCollection<SubdivisionFeatureProperties>;
    eras: Record<string, GeometryCollection<SubdivisionFeatureProperties>>;
  };
};

type SubdivisionsTopology = Topology<{
  subdivisions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type BrazilStatesTopology = Topology<{
  states: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type ArgentinaProvincesTopology = Topology<{
  provinces: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type ChinaProvincesTopology = Topology<{
  provinces: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type MexicoStatesTopology = Topology<{
  states: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type IndiaStatesTopology = Topology<{
  states: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type RussiaRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type ItalyRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type JapanRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type SpainRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type FranceRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type ChileRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type BahamasRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type IndonesiaRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type BangladeshRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type EgyptRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type ColombiaRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type GermanyRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type UkraineRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type PakistanRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type SouthKoreaRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type NorthKoreaRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type KyrgyzstanRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type TurkeyProvincesTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type NorwayCountiesTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type SwedenCountiesTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type NetherlandsProvincesTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type NewZealandRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type PolandVoivodeshipsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
}>;

type SouthAfricaRegionsTopology = Topology<{
  regions: GeometryCollection<SubdivisionFeatureProperties>;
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
let cachedUsHistoryTopology: UsHistoryTopology | null = null;
let usHistoryInflightPromise: Promise<UsHistoryTopology> | null = null;
let cachedSubdivisionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let subdivisionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedBrazilStatesFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let brazilStatesInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedArgentinaProvincesFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let argentinaProvincesInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedChinaProvincesFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let chinaProvincesInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedMexicoStatesFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let mexicoStatesInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedIndiaStatesFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let indiaStatesInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedRussiaRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let russiaRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedItalyRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let italyRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedJapanRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let japanRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedSpainRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let spainRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedFranceRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let franceRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedChileRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let chileRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedBahamasRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let bahamasRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedIndonesiaRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let indonesiaRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedBangladeshRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let bangladeshRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedEgyptRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let egyptRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedColombiaRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let colombiaRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedGermanyRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let germanyRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedUkraineRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let ukraineRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedPakistanRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let pakistanRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedSouthKoreaRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let southKoreaRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedNorthKoreaRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let northKoreaRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedKyrgyzstanRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let kyrgyzstanRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedTurkeyProvincesFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let turkeyProvincesInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedNorwayCountiesFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let norwayCountiesInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedSwedenCountiesFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let swedenCountiesInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedNetherlandsProvincesFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let netherlandsProvincesInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedNewZealandRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let newZealandRegionsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedPolandVoivodeshipsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let polandVoivodeshipsInflightPromise: Promise<
  FeatureCollection<Geometry, SubdivisionFeatureProperties>
> | null = null;
let cachedSouthAfricaRegionsFeatureCollection: FeatureCollection<
  Geometry,
  SubdivisionFeatureProperties
> | null = null;
let southAfricaRegionsInflightPromise: Promise<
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

/**
 * Loads the US history topology: the 50 base states plus one geometry collection per era,
 * built by scripts/build-us-history-topo.mjs from the same public-domain us-states source.
 */
async function loadUsHistoryTopology(): Promise<UsHistoryTopology> {
  if (cachedUsHistoryTopology) return cachedUsHistoryTopology;
  if (!usHistoryInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/us-history-10m-usps.json`;
    usHistoryInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok) throw new Error(t('editor.geometry.statesFailed', { status: res.status }));
        return res.json() as Promise<UsHistoryTopology>;
      })
      .then((topo) => {
        cachedUsHistoryTopology = topo;
        return topo;
      })
      .catch((err) => {
        usHistoryInflightPromise = null;
        throw err;
      });
  }
  return usHistoryInflightPromise;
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

async function loadBrazilStatesFeatureCollection() {
  if (cachedBrazilStatesFeatureCollection) return cachedBrazilStatesFeatureCollection;
  if (!brazilStatesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/brazil-states-50m-iso3166.json`;
    brazilStatesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.brazilStatesFailed', { status: res.status }));
        return res.json() as Promise<BrazilStatesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.states) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedBrazilStatesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        brazilStatesInflightPromise = null;
        throw err;
      });
  }
  return brazilStatesInflightPromise;
}

async function loadArgentinaProvincesFeatureCollection() {
  if (cachedArgentinaProvincesFeatureCollection) return cachedArgentinaProvincesFeatureCollection;
  if (!argentinaProvincesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/argentina-provinces-10m-iso3166.json`;
    argentinaProvincesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(
            t('editor.geometry.argentinaProvincesFailed', { status: res.status }),
          );
        return res.json() as Promise<ArgentinaProvincesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.provinces) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedArgentinaProvincesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        argentinaProvincesInflightPromise = null;
        throw err;
      });
  }
  return argentinaProvincesInflightPromise;
}

async function loadChinaProvincesFeatureCollection() {
  if (cachedChinaProvincesFeatureCollection) return cachedChinaProvincesFeatureCollection;
  if (!chinaProvincesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/china-provinces-50m-iso3166.json`;
    chinaProvincesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.chinaProvincesFailed', { status: res.status }));
        return res.json() as Promise<ChinaProvincesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.provinces) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedChinaProvincesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        chinaProvincesInflightPromise = null;
        throw err;
      });
  }
  return chinaProvincesInflightPromise;
}

async function loadMexicoStatesFeatureCollection() {
  if (cachedMexicoStatesFeatureCollection) return cachedMexicoStatesFeatureCollection;
  if (!mexicoStatesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/mexico-states-10m-iso3166.json`;
    mexicoStatesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.mexicoStatesFailed', { status: res.status }));
        return res.json() as Promise<MexicoStatesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.states) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedMexicoStatesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        mexicoStatesInflightPromise = null;
        throw err;
      });
  }
  return mexicoStatesInflightPromise;
}

async function loadIndiaStatesFeatureCollection() {
  if (cachedIndiaStatesFeatureCollection) return cachedIndiaStatesFeatureCollection;
  if (!indiaStatesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/india-states-50m-iso3166.json`;
    indiaStatesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.indiaStatesFailed', { status: res.status }));
        return res.json() as Promise<IndiaStatesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.states) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedIndiaStatesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        indiaStatesInflightPromise = null;
        throw err;
      });
  }
  return indiaStatesInflightPromise;
}

async function loadRussiaRegionsFeatureCollection() {
  if (cachedRussiaRegionsFeatureCollection) return cachedRussiaRegionsFeatureCollection;
  if (!russiaRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/russia-regions-50m-iso3166.json`;
    russiaRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.russiaRegionsFailed', { status: res.status }));
        return res.json() as Promise<RussiaRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedRussiaRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        russiaRegionsInflightPromise = null;
        throw err;
      });
  }
  return russiaRegionsInflightPromise;
}

async function loadItalyRegionsFeatureCollection() {
  if (cachedItalyRegionsFeatureCollection) return cachedItalyRegionsFeatureCollection;
  if (!italyRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/italy-regions-10m-iso3166.json`;
    italyRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.italyRegionsFailed', { status: res.status }));
        return res.json() as Promise<ItalyRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedItalyRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        italyRegionsInflightPromise = null;
        throw err;
      });
  }
  return italyRegionsInflightPromise;
}

async function loadJapanRegionsFeatureCollection() {
  if (cachedJapanRegionsFeatureCollection) return cachedJapanRegionsFeatureCollection;
  if (!japanRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/japan-prefectures-10m-iso3166.json`;
    japanRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.japanPrefecturesFailed', { status: res.status }));
        return res.json() as Promise<JapanRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedJapanRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        japanRegionsInflightPromise = null;
        throw err;
      });
  }
  return japanRegionsInflightPromise;
}

async function loadSpainRegionsFeatureCollection() {
  if (cachedSpainRegionsFeatureCollection) return cachedSpainRegionsFeatureCollection;
  if (!spainRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/spain-regions-10m-iso3166.json`;
    spainRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.spainRegionsFailed', { status: res.status }));
        return res.json() as Promise<SpainRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedSpainRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        spainRegionsInflightPromise = null;
        throw err;
      });
  }
  return spainRegionsInflightPromise;
}

async function loadFranceRegionsFeatureCollection() {
  if (cachedFranceRegionsFeatureCollection) return cachedFranceRegionsFeatureCollection;
  if (!franceRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/france-regions-10m-iso3166.json`;
    franceRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.franceRegionsFailed', { status: res.status }));
        return res.json() as Promise<FranceRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedFranceRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        franceRegionsInflightPromise = null;
        throw err;
      });
  }
  return franceRegionsInflightPromise;
}

async function loadChileRegionsFeatureCollection() {
  if (cachedChileRegionsFeatureCollection) return cachedChileRegionsFeatureCollection;
  if (!chileRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/chile-regions-10m-iso3166.json`;
    chileRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.chileRegionsFailed', { status: res.status }));
        return res.json() as Promise<ChileRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedChileRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        chileRegionsInflightPromise = null;
        throw err;
      });
  }
  return chileRegionsInflightPromise;
}

async function loadBahamasRegionsFeatureCollection() {
  if (cachedBahamasRegionsFeatureCollection) return cachedBahamasRegionsFeatureCollection;
  if (!bahamasRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/bahamas-regions-10m-iso3166.json`;
    bahamasRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.bahamasRegionsFailed', { status: res.status }));
        return res.json() as Promise<BahamasRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedBahamasRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        bahamasRegionsInflightPromise = null;
        throw err;
      });
  }
  return bahamasRegionsInflightPromise;
}

async function loadIndonesiaRegionsFeatureCollection() {
  if (cachedIndonesiaRegionsFeatureCollection) return cachedIndonesiaRegionsFeatureCollection;
  if (!indonesiaRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/indonesia-provinces-10m-iso3166.json`;
    indonesiaRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.indonesiaProvincesFailed', { status: res.status }));
        return res.json() as Promise<IndonesiaRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedIndonesiaRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        indonesiaRegionsInflightPromise = null;
        throw err;
      });
  }
  return indonesiaRegionsInflightPromise;
}

async function loadBangladeshRegionsFeatureCollection() {
  if (cachedBangladeshRegionsFeatureCollection) return cachedBangladeshRegionsFeatureCollection;
  if (!bangladeshRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/bangladesh-divisions-10m-iso3166.json`;
    bangladeshRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.bangladeshDivisionsFailed', { status: res.status }));
        return res.json() as Promise<BangladeshRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedBangladeshRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        bangladeshRegionsInflightPromise = null;
        throw err;
      });
  }
  return bangladeshRegionsInflightPromise;
}

async function loadEgyptRegionsFeatureCollection() {
  if (cachedEgyptRegionsFeatureCollection) return cachedEgyptRegionsFeatureCollection;
  if (!egyptRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/egypt-governorates-10m-iso3166.json`;
    egyptRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.egyptGovernoratesFailed', { status: res.status }));
        return res.json() as Promise<EgyptRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedEgyptRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        egyptRegionsInflightPromise = null;
        throw err;
      });
  }
  return egyptRegionsInflightPromise;
}

async function loadColombiaRegionsFeatureCollection() {
  if (cachedColombiaRegionsFeatureCollection) return cachedColombiaRegionsFeatureCollection;
  if (!colombiaRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/colombia-departments-10m-iso3166.json`;
    colombiaRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.colombiaDepartmentsFailed', { status: res.status }));
        return res.json() as Promise<ColombiaRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedColombiaRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        colombiaRegionsInflightPromise = null;
        throw err;
      });
  }
  return colombiaRegionsInflightPromise;
}

async function loadGermanyRegionsFeatureCollection() {
  if (cachedGermanyRegionsFeatureCollection) return cachedGermanyRegionsFeatureCollection;
  if (!germanyRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/germany-states-10m-iso3166.json`;
    germanyRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.germanyStatesFailed', { status: res.status }));
        return res.json() as Promise<GermanyRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedGermanyRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        germanyRegionsInflightPromise = null;
        throw err;
      });
  }
  return germanyRegionsInflightPromise;
}

async function loadUkraineRegionsFeatureCollection() {
  if (cachedUkraineRegionsFeatureCollection) return cachedUkraineRegionsFeatureCollection;
  if (!ukraineRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/ukraine-regions-10m-iso3166.json`;
    ukraineRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.ukraineRegionsFailed', { status: res.status }));
        return res.json() as Promise<UkraineRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedUkraineRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        ukraineRegionsInflightPromise = null;
        throw err;
      });
  }
  return ukraineRegionsInflightPromise;
}

async function loadPakistanRegionsFeatureCollection() {
  if (cachedPakistanRegionsFeatureCollection) return cachedPakistanRegionsFeatureCollection;
  if (!pakistanRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/pakistan-regions-10m-iso3166.json`;
    pakistanRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.pakistanRegionsFailed', { status: res.status }));
        return res.json() as Promise<PakistanRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedPakistanRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        pakistanRegionsInflightPromise = null;
        throw err;
      });
  }
  return pakistanRegionsInflightPromise;
}

async function loadSouthKoreaRegionsFeatureCollection() {
  if (cachedSouthKoreaRegionsFeatureCollection) return cachedSouthKoreaRegionsFeatureCollection;
  if (!southKoreaRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/south-korea-regions-10m-iso3166.json`;
    southKoreaRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.southKoreaRegionsFailed', { status: res.status }));
        return res.json() as Promise<SouthKoreaRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedSouthKoreaRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        southKoreaRegionsInflightPromise = null;
        throw err;
      });
  }
  return southKoreaRegionsInflightPromise;
}

async function loadNorthKoreaRegionsFeatureCollection() {
  if (cachedNorthKoreaRegionsFeatureCollection) return cachedNorthKoreaRegionsFeatureCollection;
  if (!northKoreaRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/north-korea-regions-10m-iso3166.json`;
    northKoreaRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.northKoreaRegionsFailed', { status: res.status }));
        return res.json() as Promise<NorthKoreaRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedNorthKoreaRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        northKoreaRegionsInflightPromise = null;
        throw err;
      });
  }
  return northKoreaRegionsInflightPromise;
}

async function loadKyrgyzstanRegionsFeatureCollection() {
  if (cachedKyrgyzstanRegionsFeatureCollection) return cachedKyrgyzstanRegionsFeatureCollection;
  if (!kyrgyzstanRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/kyrgyzstan-regions-10m-iso3166.json`;
    kyrgyzstanRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.kyrgyzstanRegionsFailed', { status: res.status }));
        return res.json() as Promise<KyrgyzstanRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedKyrgyzstanRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        kyrgyzstanRegionsInflightPromise = null;
        throw err;
      });
  }
  return kyrgyzstanRegionsInflightPromise;
}

async function loadTurkeyProvincesFeatureCollection() {
  if (cachedTurkeyProvincesFeatureCollection) return cachedTurkeyProvincesFeatureCollection;
  if (!turkeyProvincesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/turkey-provinces-10m-iso3166.json`;
    turkeyProvincesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.turkeyProvincesFailed', { status: res.status }));
        return res.json() as Promise<TurkeyProvincesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedTurkeyProvincesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        turkeyProvincesInflightPromise = null;
        throw err;
      });
  }
  return turkeyProvincesInflightPromise;
}

async function loadNorwayCountiesFeatureCollection() {
  if (cachedNorwayCountiesFeatureCollection) return cachedNorwayCountiesFeatureCollection;
  if (!norwayCountiesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/norway-counties-10m-iso3166.json`;
    norwayCountiesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.norwayCountiesFailed', { status: res.status }));
        return res.json() as Promise<NorwayCountiesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedNorwayCountiesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        norwayCountiesInflightPromise = null;
        throw err;
      });
  }
  return norwayCountiesInflightPromise;
}

async function loadSwedenCountiesFeatureCollection() {
  if (cachedSwedenCountiesFeatureCollection) return cachedSwedenCountiesFeatureCollection;
  if (!swedenCountiesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/sweden-counties-10m-iso3166.json`;
    swedenCountiesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.swedenCountiesFailed', { status: res.status }));
        return res.json() as Promise<SwedenCountiesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedSwedenCountiesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        swedenCountiesInflightPromise = null;
        throw err;
      });
  }
  return swedenCountiesInflightPromise;
}

async function loadNetherlandsProvincesFeatureCollection() {
  if (cachedNetherlandsProvincesFeatureCollection) return cachedNetherlandsProvincesFeatureCollection;
  if (!netherlandsProvincesInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/netherlands-provinces-10m-iso3166.json`;
    netherlandsProvincesInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.netherlandsProvincesFailed', { status: res.status }));
        return res.json() as Promise<NetherlandsProvincesTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedNetherlandsProvincesFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        netherlandsProvincesInflightPromise = null;
        throw err;
      });
  }
  return netherlandsProvincesInflightPromise;
}

async function loadNewZealandRegionsFeatureCollection() {
  if (cachedNewZealandRegionsFeatureCollection) return cachedNewZealandRegionsFeatureCollection;
  if (!newZealandRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/new-zealand-regions-10m-iso3166.json`;
    newZealandRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.newZealandRegionsFailed', { status: res.status }));
        return res.json() as Promise<NewZealandRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedNewZealandRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        newZealandRegionsInflightPromise = null;
        throw err;
      });
  }
  return newZealandRegionsInflightPromise;
}

async function loadPolandVoivodeshipsFeatureCollection() {
  if (cachedPolandVoivodeshipsFeatureCollection) return cachedPolandVoivodeshipsFeatureCollection;
  if (!polandVoivodeshipsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/poland-voivodeships-10m-iso3166.json`;
    polandVoivodeshipsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(t('editor.geometry.polandVoivodeshipsFailed', { status: res.status }));
        return res.json() as Promise<PolandVoivodeshipsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedPolandVoivodeshipsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        polandVoivodeshipsInflightPromise = null;
        throw err;
      });
  }
  return polandVoivodeshipsInflightPromise;
}

async function loadSouthAfricaRegionsFeatureCollection() {
  if (cachedSouthAfricaRegionsFeatureCollection) return cachedSouthAfricaRegionsFeatureCollection;
  if (!southAfricaRegionsInflightPromise) {
    const topoUrl = `${import.meta.env.BASE_URL}topo/south-africa-provinces-10m-iso3166.json`;
    southAfricaRegionsInflightPromise = fetch(topoUrl)
      .then((res) => {
        if (!res.ok)
          throw new Error(
            t('editor.geometry.southAfricaProvincesFailed', { status: res.status }),
          );
        return res.json() as Promise<SouthAfricaRegionsTopology>;
      })
      .then((topo) => {
        const fc = feature(topo, topo.objects.regions) as unknown as FeatureCollection<
          Geometry,
          SubdivisionFeatureProperties
        >;
        cachedSouthAfricaRegionsFeatureCollection = fc;
        return fc;
      })
      .catch((err) => {
        southAfricaRegionsInflightPromise = null;
        throw err;
      });
  }
  return southAfricaRegionsInflightPromise;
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
  /** Fit to a custom lon/lat ring when a rectangular frame would include empty corners. */
  fitPolygon?: readonly (readonly [number, number])[];
  /** Clip projected shapes to the padded viewport so off-frame geography never renders. */
  clipToViewport?: boolean;
  /** Rotate the projection to center regional maps on another meridian (e.g. Oceania at 180°). */
  rotation?: readonly [number, number];
}

function ringPolygon(ring: readonly (readonly [number, number])[]): Polygon {
  const coordinates = ring.map(([lon, lat]) => [lon, lat]);
  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];
  if (!first || !last) return { type: 'Polygon', coordinates: [[]] };
  if (first[0] !== last[0] || first[1] !== last[1]) coordinates.push([first[0], first[1]]);
  return { type: 'Polygon', coordinates: [coordinates] };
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
    const target = options.fitPolygon
      ? (ringPolygon(options.fitPolygon) as unknown as GeoPermissibleObjects)
      : options.fitFrame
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
  /** Fit the projection to a custom lon/lat ring when a rectangle would be too loose. */
  fitPolygon?: readonly (readonly [number, number])[];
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

/**
 * Asia fits its 52 region shapes with a tight outline ring. A rectangular frame spanning
 * 25°E–180°E made Natural Earth 1 include empty Arctic and Pacific corners, shrinking the map.
 */
export const ASIA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: true,
  microstateIds: ASIA_MICROSTATE_IDS,
  fitPolygon: ASIA_FIT_POLYGON,
  clipToViewport: true,
};

/** The Middle East keeps Bahrain's callout pin. */
export const MIDDLE_EAST_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: true,
  microstateIds: MIDDLE_EAST_MICROSTATE_IDS,
  fitFrame: MIDDLE_EAST_MAP_FRAME,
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

/** Canada crops the Arctic archipelago and both coasts; the map has no microstate pins. */
export const CANADA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: CANADA_MAP_FRAME,
  clipToViewport: true,
};

/** Brazil fits the South American country's own bounds; the map has no microstate pins. */
export const BRAZIL_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: BRAZIL_MAP_FRAME,
  clipToViewport: true,
};

/** Argentina fits the tall South American country's own bounds; no microstate pins. */
export const ARGENTINA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: ARGENTINA_MAP_FRAME,
  clipToViewport: true,
};

/** China fits the mainland's own bounds; the map has no microstate pins. */
export const CHINA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: CHINA_MAP_FRAME,
  clipToViewport: true,
};

/** Australia fits the continent's own bounds; the map has no microstate pins. */
export const AUSTRALIA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: AUSTRALIA_MAP_FRAME,
  clipToViewport: true,
};

/** The UK fits Great Britain and Northern Ireland; no microstate pins. */
export const UK_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: UK_MAP_FRAME,
  clipToViewport: true,
};

/** Mexico fits the country's own bounds; the map has no microstate pins. */
export const MEXICO_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: MEXICO_MAP_FRAME,
  clipToViewport: true,
};

/** India fits the subcontinent and its island chains; no microstate pins. */
export const INDIA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: INDIA_MAP_FRAME,
  clipToViewport: true,
};

/** Russia centers on 100°E so Chukotka's antimeridian span stays on one canvas. */
export const RUSSIA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  rotation: RUSSIA_MAP_ROTATION,
  clipToViewport: true,
};

/** Italy fits the mainland plus Sicily and Sardinia; no microstate pins. */
export const ITALY_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: ITALY_MAP_FRAME,
  clipToViewport: true,
};

/** Japan fits the main islands plus Okinawa; no microstate pins. */
export const JAPAN_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: JAPAN_MAP_FRAME,
  clipToViewport: true,
};

/** Spain fits the mainland, the Balearic and Canary Islands, and the North African enclaves. */
export const SPAIN_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: SPAIN_MAP_FRAME,
  clipToViewport: true,
};

/** France fits metropolitan France and Corsica; the overseas regions are excluded. */
export const FRANCE_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: FRANCE_MAP_FRAME,
  clipToViewport: true,
};

/** Chile fits mainland Chile; the remote Pacific islands of Valparaíso are clipped out. */
export const CHILE_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: CHILE_MAP_FRAME,
  clipToViewport: true,
};

/** The Bahamas fits the whole archipelago; no microstate pins. */
export const BAHAMAS_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: BAHAMAS_MAP_FRAME,
  clipToViewport: true,
};

/** Indonesia fits the whole archipelago, from Sumatra to Papua; no microstate pins. */
export const INDONESIA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: INDONESIA_MAP_FRAME,
  clipToViewport: true,
};

/** Bangladesh fits all 7 divisions; no microstate pins. */
export const BANGLADESH_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: BANGLADESH_MAP_FRAME,
  clipToViewport: true,
};

/** Egypt fits the whole country, from Matrouh to Sinai and the Red Sea; no microstate pins. */
export const EGYPT_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: EGYPT_MAP_FRAME,
  clipToViewport: true,
};

/** Colombia fits the mainland plus the offshore San Andrés archipelago; no microstate pins. */
export const COLOMBIA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: COLOMBIA_MAP_FRAME,
  clipToViewport: true,
};

/** Germany fits all 16 states; no microstate pins. */
export const GERMANY_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: GERMANY_MAP_FRAME,
  clipToViewport: true,
};

/** Ukraine fits all 27 regions, including Crimea; no microstate pins. */
export const UKRAINE_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: UKRAINE_MAP_FRAME,
  clipToViewport: true,
};

/** Pakistan fits all 7 regions; no microstate pins. */
export const PAKISTAN_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: PAKISTAN_MAP_FRAME,
  clipToViewport: true,
};

/** South Korea fits all 17 regions including Jeju; no microstate pins. */
export const SOUTH_KOREA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: SOUTH_KOREA_MAP_FRAME,
  clipToViewport: true,
};

/** North Korea fits all 11 regions; no microstate pins. */
export const NORTH_KOREA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: NORTH_KOREA_MAP_FRAME,
  clipToViewport: true,
};

/** Kyrgyzstan fits all 8 regions; no microstate pins. */
export const KYRGYZSTAN_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: KYRGYZSTAN_MAP_FRAME,
  clipToViewport: true,
};

/** Turkey fits all 81 provinces; no microstate pins. */
export const TURKEY_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: TURKEY_MAP_FRAME,
  clipToViewport: true,
};

/** Norway fits its 15 mainland counties; Jan Mayen is clipped out by the frame. */
export const NORWAY_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: NORWAY_MAP_FRAME,
  clipToViewport: true,
};

/** Sweden fits all 21 counties, Gotland included; no microstate pins. */
export const SWEDEN_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: SWEDEN_MAP_FRAME,
  clipToViewport: true,
};

/** The European Netherlands fits all 12 provinces; no microstate pins. */
export const NETHERLANDS_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: NETHERLANDS_MAP_FRAME,
  clipToViewport: true,
};

/** New Zealand fits all 16 North/South Island regions; Chatham and outlying islands are outside the frame. */
export const NEW_ZEALAND_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: NEW_ZEALAND_MAP_FRAME,
  clipToViewport: true,
};

/** Poland fits all 16 voivodeships; no microstate pins. */
export const POLAND_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: POLAND_MAP_FRAME,
  clipToViewport: true,
};

/** South Africa fits the mainland; the Prince Edward Islands are clipped. */
export const SOUTH_AFRICA_PROJECT_OPTIONS: ProjectGeometryOptions = {
  worldProjection: false,
  includeMicrostates: false,
  fitFrame: SOUTH_AFRICA_MAP_FRAME,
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
    fitPolygon,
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
    { fitFrame, fitPolygon, clipToViewport, rotation },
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
 * County map bundle: a state's counties (or the full national collection) fitted to the
 * viewport with the composite US projection, so county maps share the visual language of
 * the 50-state map. Albers USA places Alaska and Hawaii as insets.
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
  usHistoryEra: UsHistoryEraId | null = null,
) {
  const isUsStates = baseMap === 'us_states';
  const isUsHistory = baseMap === 'us_history';
  const isUsCanada = baseMap === 'us_canada';
  const isCanada = baseMap === 'canada';
  const isBrazil = baseMap === 'brazil';
  const isArgentina = baseMap === 'argentina';
  const isChina = baseMap === 'china';
  const isAustralia = baseMap === 'australia';
  const isUk = baseMap === 'uk';
  const isMexico = baseMap === 'mexico';
  const isIndia = baseMap === 'india';
  const isRussia = baseMap === 'russia';
  const isItaly = baseMap === 'italy';
  const isJapan = baseMap === 'japan';
  const isFrance = baseMap === 'france';
  const isSpain = baseMap === 'spain';
  const isChile = baseMap === 'chile';
  const isBahamas = baseMap === 'bahamas';
  const isIndonesia = baseMap === 'indonesia';
  const isBangladesh = baseMap === 'bangladesh';
  const isEgypt = baseMap === 'egypt';
  const isColombia = baseMap === 'colombia';
  const isGermany = baseMap === 'germany';
  const isUkraine = baseMap === 'ukraine';
  const isPakistan = baseMap === 'pakistan';
  const isSouthKorea = baseMap === 'south_korea';
  const isNorthKorea = baseMap === 'north_korea';
  const isKyrgyzstan = baseMap === 'kyrgyzstan';
  const isTurkey = baseMap === 'turkey';
  const isNorway = baseMap === 'norway';
  const isSweden = baseMap === 'sweden';
  const isNetherlands = baseMap === 'netherlands';
  const isNewZealand = baseMap === 'new_zealand';
  const isPoland = baseMap === 'poland';
  const isSouthAfrica = baseMap === 'south_africa';
  const isEurope = baseMap === 'europe';
  const isSouthAmerica = baseMap === 'south_america';
  const isNorthAmerica = baseMap === 'north_america';
  const isCaribbean = baseMap === 'caribbean';
  const isAfrica = baseMap === 'africa';
  const isAsia = baseMap === 'asia';
  const isMiddleEast = baseMap === 'middle_east';
  const isOceania = baseMap === 'oceania';
  const countyMap = countyMapForBaseMap(baseMap);
  const isLocalMap = countyMap !== null;
  /** The national county map reuses the shared topology unfiltered. */
  const isAllCounties = baseMap === 'us_counties';
  const isTerritoryMap = isTerritoryBaseMap(baseMap);
  const showUsStates = flags.showUsStates;
  const showCanadaProvinces = flags.showCanadaProvinces;
  const showUkNations = flags.showUkNations;
  const showAustraliaStates = flags.showAustraliaStates;
  // Europe reuses the world topology, filtered down to European regions. The US map needs
  // it too when the five territories are shown. Local maps only need their own topology.
  const needsWorld =
    (!isUsStates &&
      !isUsHistory &&
      !isUsCanada &&
      !isCanada &&
      !isBrazil &&
      !isArgentina &&
      !isChina &&
      !isAustralia &&
      !isUk &&
      !isMexico &&
      !isIndia &&
      !isRussia &&
      !isItaly &&
      !isJapan &&
      !isFrance &&
      !isSpain &&
      !isChile &&
      !isBahamas &&
      !isIndonesia &&
      !isBangladesh &&
      !isEgypt &&
      !isColombia &&
      !isGermany &&
      !isUkraine &&
      !isPakistan &&
      !isSouthKorea &&
      !isNorthKorea &&
      !isKyrgyzstan &&
      !isTurkey &&
      !isNorway &&
      !isSweden &&
      !isNetherlands &&
      !isNewZealand &&
      !isPoland &&
      !isSouthAfrica &&
      !isLocalMap &&
      !isAllCounties) ||
    showUsTerritories;
  const needsUsStates = isUsStates || isUsCanada || (baseMap === 'world' && showUsStates);
  // The Europe map can split the UK; the other break-up options stay world-only.
  const needsSubdivisions =
    baseMap === 'world'
      ? showCanadaProvinces || showUkNations || showAustraliaStates
      : isEurope
        ? showUkNations
        : isUsCanada || isCanada || isAustralia || isUk;

  const [fc, setFc] = useState<FeatureCollection<Geometry, CountryFeatureProperties> | null>(
    cachedFeatureCollection,
  );
  const [statesFc, setStatesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedStatesFeatureCollection);
  const [usHistoryTopo, setUsHistoryTopo] = useState<UsHistoryTopology | null>(
    cachedUsHistoryTopology,
  );
  const [subdivisionsFc, setSubdivisionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedSubdivisionsFeatureCollection);
  const [brazilStatesFc, setBrazilStatesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedBrazilStatesFeatureCollection);
  const [argentinaProvincesFc, setArgentinaProvincesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedArgentinaProvincesFeatureCollection);
  const [chinaProvincesFc, setChinaProvincesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedChinaProvincesFeatureCollection);
  const [mexicoStatesFc, setMexicoStatesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedMexicoStatesFeatureCollection);
  const [indiaStatesFc, setIndiaStatesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedIndiaStatesFeatureCollection);
  const [russiaRegionsFc, setRussiaRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedRussiaRegionsFeatureCollection);
  const [italyRegionsFc, setItalyRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedItalyRegionsFeatureCollection);
  const [japanRegionsFc, setJapanRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedJapanRegionsFeatureCollection);
  const [spainRegionsFc, setSpainRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedSpainRegionsFeatureCollection);
  const [franceRegionsFc, setFranceRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedFranceRegionsFeatureCollection);
  const [chileRegionsFc, setChileRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedChileRegionsFeatureCollection);
  const [bahamasRegionsFc, setBahamasRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedBahamasRegionsFeatureCollection);
  const [indonesiaRegionsFc, setIndonesiaRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedIndonesiaRegionsFeatureCollection);
  const [bangladeshRegionsFc, setBangladeshRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedBangladeshRegionsFeatureCollection);
  const [egyptRegionsFc, setEgyptRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedEgyptRegionsFeatureCollection);
  const [colombiaRegionsFc, setColombiaRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedColombiaRegionsFeatureCollection);
  const [germanyRegionsFc, setGermanyRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedGermanyRegionsFeatureCollection);
  const [ukraineRegionsFc, setUkraineRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedUkraineRegionsFeatureCollection);
  const [pakistanRegionsFc, setPakistanRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedPakistanRegionsFeatureCollection);
  const [southKoreaRegionsFc, setSouthKoreaRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedSouthKoreaRegionsFeatureCollection);
  const [northKoreaRegionsFc, setNorthKoreaRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedNorthKoreaRegionsFeatureCollection);
  const [kyrgyzstanRegionsFc, setKyrgyzstanRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedKyrgyzstanRegionsFeatureCollection);
  const [turkeyProvincesFc, setTurkeyProvincesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedTurkeyProvincesFeatureCollection);
  const [norwayCountiesFc, setNorwayCountiesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedNorwayCountiesFeatureCollection);
  const [swedenCountiesFc, setSwedenCountiesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedSwedenCountiesFeatureCollection);
  const [netherlandsProvincesFc, setNetherlandsProvincesFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedNetherlandsProvincesFeatureCollection);
  const [newZealandRegionsFc, setNewZealandRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedNewZealandRegionsFeatureCollection);
  const [polandVoivodeshipsFc, setPolandVoivodeshipsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedPolandVoivodeshipsFeatureCollection);
  const [southAfricaRegionsFc, setSouthAfricaRegionsFc] = useState<
    FeatureCollection<Geometry, SubdivisionFeatureProperties> | null
  >(cachedSouthAfricaRegionsFeatureCollection);
  const [countiesFc, setCountiesFc] = useState<
    FeatureCollection<Geometry, CountyFeatureProperties> | null
  >(cachedCountiesFeatureCollection);
  const [territoriesFc, setTerritoriesFc] = useState<
    FeatureCollection<Geometry, TerritoryFeatureProperties> | null
  >(cachedTerritoriesFeatureCollection);
  const [error, setError] = useState<string | null>(null);
  const [statesError, setStatesError] = useState<string | null>(null);
  const [usHistoryError, setUsHistoryError] = useState<string | null>(null);
  const [subdivisionsError, setSubdivisionsError] = useState<string | null>(null);
  const [brazilStatesError, setBrazilStatesError] = useState<string | null>(null);
  const [argentinaProvincesError, setArgentinaProvincesError] = useState<string | null>(null);
  const [chinaProvincesError, setChinaProvincesError] = useState<string | null>(null);
  const [mexicoStatesError, setMexicoStatesError] = useState<string | null>(null);
  const [indiaStatesError, setIndiaStatesError] = useState<string | null>(null);
  const [russiaRegionsError, setRussiaRegionsError] = useState<string | null>(null);
  const [italyRegionsError, setItalyRegionsError] = useState<string | null>(null);
  const [japanRegionsError, setJapanRegionsError] = useState<string | null>(null);
  const [spainRegionsError, setSpainRegionsError] = useState<string | null>(null);
  const [franceRegionsError, setFranceRegionsError] = useState<string | null>(null);
  const [chileRegionsError, setChileRegionsError] = useState<string | null>(null);
  const [bahamasRegionsError, setBahamasRegionsError] = useState<string | null>(null);
  const [indonesiaRegionsError, setIndonesiaRegionsError] = useState<string | null>(null);
  const [bangladeshRegionsError, setBangladeshRegionsError] = useState<string | null>(null);
  const [egyptRegionsError, setEgyptRegionsError] = useState<string | null>(null);
  const [colombiaRegionsError, setColombiaRegionsError] = useState<string | null>(null);
  const [germanyRegionsError, setGermanyRegionsError] = useState<string | null>(null);
  const [ukraineRegionsError, setUkraineRegionsError] = useState<string | null>(null);
  const [pakistanRegionsError, setPakistanRegionsError] = useState<string | null>(null);
  const [southKoreaRegionsError, setSouthKoreaRegionsError] = useState<string | null>(null);
  const [northKoreaRegionsError, setNorthKoreaRegionsError] = useState<string | null>(null);
  const [kyrgyzstanRegionsError, setKyrgyzstanRegionsError] = useState<string | null>(null);
  const [turkeyProvincesError, setTurkeyProvincesError] = useState<string | null>(null);
  const [norwayCountiesError, setNorwayCountiesError] = useState<string | null>(null);
  const [swedenCountiesError, setSwedenCountiesError] = useState<string | null>(null);
  const [netherlandsProvincesError, setNetherlandsProvincesError] = useState<string | null>(null);
  const [newZealandRegionsError, setNewZealandRegionsError] = useState<string | null>(null);
  const [polandVoivodeshipsError, setPolandVoivodeshipsError] = useState<string | null>(null);
  const [southAfricaRegionsError, setSouthAfricaRegionsError] = useState<string | null>(null);
  const [countiesError, setCountiesError] = useState<string | null>(null);
  const [territoriesError, setTerritoriesError] = useState<string | null>(null);
  const [statesUnavailable, setStatesUnavailable] = useState(false);
  const [usHistoryUnavailable, setUsHistoryUnavailable] = useState(false);
  const [subdivisionsUnavailable, setSubdivisionsUnavailable] = useState(false);
  const [brazilStatesUnavailable, setBrazilStatesUnavailable] = useState(false);
  const [argentinaProvincesUnavailable, setArgentinaProvincesUnavailable] = useState(false);
  const [chinaProvincesUnavailable, setChinaProvincesUnavailable] = useState(false);
  const [mexicoStatesUnavailable, setMexicoStatesUnavailable] = useState(false);
  const [indiaStatesUnavailable, setIndiaStatesUnavailable] = useState(false);
  const [russiaRegionsUnavailable, setRussiaRegionsUnavailable] = useState(false);
  const [italyRegionsUnavailable, setItalyRegionsUnavailable] = useState(false);
  const [japanRegionsUnavailable, setJapanRegionsUnavailable] = useState(false);
  const [spainRegionsUnavailable, setSpainRegionsUnavailable] = useState(false);
  const [franceRegionsUnavailable, setFranceRegionsUnavailable] = useState(false);
  const [chileRegionsUnavailable, setChileRegionsUnavailable] = useState(false);
  const [bahamasRegionsUnavailable, setBahamasRegionsUnavailable] = useState(false);
  const [indonesiaRegionsUnavailable, setIndonesiaRegionsUnavailable] = useState(false);
  const [bangladeshRegionsUnavailable, setBangladeshRegionsUnavailable] = useState(false);
  const [egyptRegionsUnavailable, setEgyptRegionsUnavailable] = useState(false);
  const [colombiaRegionsUnavailable, setColombiaRegionsUnavailable] = useState(false);
  const [germanyRegionsUnavailable, setGermanyRegionsUnavailable] = useState(false);
  const [ukraineRegionsUnavailable, setUkraineRegionsUnavailable] = useState(false);
  const [pakistanRegionsUnavailable, setPakistanRegionsUnavailable] = useState(false);
  const [southKoreaRegionsUnavailable, setSouthKoreaRegionsUnavailable] = useState(false);
  const [northKoreaRegionsUnavailable, setNorthKoreaRegionsUnavailable] = useState(false);
  const [kyrgyzstanRegionsUnavailable, setKyrgyzstanRegionsUnavailable] = useState(false);
  const [turkeyProvincesUnavailable, setTurkeyProvincesUnavailable] = useState(false);
  const [norwayCountiesUnavailable, setNorwayCountiesUnavailable] = useState(false);
  const [swedenCountiesUnavailable, setSwedenCountiesUnavailable] = useState(false);
  const [netherlandsProvincesUnavailable, setNetherlandsProvincesUnavailable] = useState(false);
  const [newZealandRegionsUnavailable, setNewZealandRegionsUnavailable] = useState(false);
  const [polandVoivodeshipsUnavailable, setPolandVoivodeshipsUnavailable] = useState(false);
  const [southAfricaRegionsUnavailable, setSouthAfricaRegionsUnavailable] = useState(false);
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

  // The US history map loads its own topology: the 50 states plus one geometry collection
  // per era, with historic borders already dissolved (see scripts/build-us-history-topo.mjs).
  useEffect(() => {
    let active = true;
    if (!isUsHistory || usHistoryTopo || usHistoryUnavailable) return;
    loadUsHistoryTopology()
      .then((loaded) => {
        if (active) setUsHistoryTopo(loaded);
      })
      .catch((err: unknown) => {
        // The history map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setUsHistoryUnavailable(true);
          setUsHistoryError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isUsHistory, usHistoryTopo, usHistoryUnavailable]);

  useEffect(() => {
    let active = true;
    if (!needsSubdivisions || subdivisionsFc || subdivisionsUnavailable) return;
    loadSubdivisionsFeatureCollection()
      .then((loaded) => {
        if (active) setSubdivisionsFc(loaded);
      })
      .catch((err: unknown) => {
        // Missing subdivision shapes fall back to the whole-country polygons, except on the
        // US + Canada and Canada maps where there is nothing else to draw.
        if (active) {
          setSubdivisionsUnavailable(true);
          if (isUsCanada || isCanada || isAustralia || isUk) {
            setSubdivisionsError(
              err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
            );
          }
        }
      });
    return () => {
      active = false;
    };
  }, [needsSubdivisions, subdivisionsFc, subdivisionsUnavailable, isUsCanada, isCanada, isAustralia, isUk]);

  useEffect(() => {
    let active = true;
    if (!isBrazil || brazilStatesFc || brazilStatesUnavailable) return;
    loadBrazilStatesFeatureCollection()
      .then((loaded) => {
        if (active) setBrazilStatesFc(loaded);
      })
      .catch((err: unknown) => {
        // The Brazil map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setBrazilStatesUnavailable(true);
          setBrazilStatesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isBrazil, brazilStatesFc, brazilStatesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isArgentina || argentinaProvincesFc || argentinaProvincesUnavailable) return;
    loadArgentinaProvincesFeatureCollection()
      .then((loaded) => {
        if (active) setArgentinaProvincesFc(loaded);
      })
      .catch((err: unknown) => {
        // The Argentina map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setArgentinaProvincesUnavailable(true);
          setArgentinaProvincesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isArgentina, argentinaProvincesFc, argentinaProvincesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isChina || chinaProvincesFc || chinaProvincesUnavailable) return;
    loadChinaProvincesFeatureCollection()
      .then((loaded) => {
        if (active) setChinaProvincesFc(loaded);
      })
      .catch((err: unknown) => {
        // The China map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setChinaProvincesUnavailable(true);
          setChinaProvincesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isChina, chinaProvincesFc, chinaProvincesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isMexico || mexicoStatesFc || mexicoStatesUnavailable) return;
    loadMexicoStatesFeatureCollection()
      .then((loaded) => {
        if (active) setMexicoStatesFc(loaded);
      })
      .catch((err: unknown) => {
        // The Mexico map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setMexicoStatesUnavailable(true);
          setMexicoStatesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isMexico, mexicoStatesFc, mexicoStatesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isIndia || indiaStatesFc || indiaStatesUnavailable) return;
    loadIndiaStatesFeatureCollection()
      .then((loaded) => {
        if (active) setIndiaStatesFc(loaded);
      })
      .catch((err: unknown) => {
        // The India map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setIndiaStatesUnavailable(true);
          setIndiaStatesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isIndia, indiaStatesFc, indiaStatesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isRussia || russiaRegionsFc || russiaRegionsUnavailable) return;
    loadRussiaRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setRussiaRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Russia map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setRussiaRegionsUnavailable(true);
          setRussiaRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isRussia, russiaRegionsFc, russiaRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isItaly || italyRegionsFc || italyRegionsUnavailable) return;
    loadItalyRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setItalyRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Italy map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setItalyRegionsUnavailable(true);
          setItalyRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isItaly, italyRegionsFc, italyRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isJapan || japanRegionsFc || japanRegionsUnavailable) return;
    loadJapanRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setJapanRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Japan map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setJapanRegionsUnavailable(true);
          setJapanRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isJapan, japanRegionsFc, japanRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isSpain || spainRegionsFc || spainRegionsUnavailable) return;
    loadSpainRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setSpainRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Spain map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setSpainRegionsUnavailable(true);
          setSpainRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isSpain, spainRegionsFc, spainRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isFrance || franceRegionsFc || franceRegionsUnavailable) return;
    loadFranceRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setFranceRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The France map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setFranceRegionsUnavailable(true);
          setFranceRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isFrance, franceRegionsFc, franceRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isChile || chileRegionsFc || chileRegionsUnavailable) return;
    loadChileRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setChileRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Chile map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setChileRegionsUnavailable(true);
          setChileRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isChile, chileRegionsFc, chileRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isBahamas || bahamasRegionsFc || bahamasRegionsUnavailable) return;
    loadBahamasRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setBahamasRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Bahamas map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setBahamasRegionsUnavailable(true);
          setBahamasRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isBahamas, bahamasRegionsFc, bahamasRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isIndonesia || indonesiaRegionsFc || indonesiaRegionsUnavailable) return;
    loadIndonesiaRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setIndonesiaRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Indonesia map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setIndonesiaRegionsUnavailable(true);
          setIndonesiaRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isIndonesia, indonesiaRegionsFc, indonesiaRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isBangladesh || bangladeshRegionsFc || bangladeshRegionsUnavailable) return;
    loadBangladeshRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setBangladeshRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Bangladesh map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setBangladeshRegionsUnavailable(true);
          setBangladeshRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isBangladesh, bangladeshRegionsFc, bangladeshRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isEgypt || egyptRegionsFc || egyptRegionsUnavailable) return;
    loadEgyptRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setEgyptRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Egypt map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setEgyptRegionsUnavailable(true);
          setEgyptRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isEgypt, egyptRegionsFc, egyptRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isColombia || colombiaRegionsFc || colombiaRegionsUnavailable) return;
    loadColombiaRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setColombiaRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Colombia map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setColombiaRegionsUnavailable(true);
          setColombiaRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isColombia, colombiaRegionsFc, colombiaRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isGermany || germanyRegionsFc || germanyRegionsUnavailable) return;
    loadGermanyRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setGermanyRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Germany map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setGermanyRegionsUnavailable(true);
          setGermanyRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isGermany, germanyRegionsFc, germanyRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isUkraine || ukraineRegionsFc || ukraineRegionsUnavailable) return;
    loadUkraineRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setUkraineRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Ukraine map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setUkraineRegionsUnavailable(true);
          setUkraineRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isUkraine, ukraineRegionsFc, ukraineRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isPakistan || pakistanRegionsFc || pakistanRegionsUnavailable) return;
    loadPakistanRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setPakistanRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Pakistan map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setPakistanRegionsUnavailable(true);
          setPakistanRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isPakistan, pakistanRegionsFc, pakistanRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isSouthKorea || southKoreaRegionsFc || southKoreaRegionsUnavailable) return;
    loadSouthKoreaRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setSouthKoreaRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The South Korea map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setSouthKoreaRegionsUnavailable(true);
          setSouthKoreaRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isSouthKorea, southKoreaRegionsFc, southKoreaRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isNorthKorea || northKoreaRegionsFc || northKoreaRegionsUnavailable) return;
    loadNorthKoreaRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setNorthKoreaRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The North Korea map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setNorthKoreaRegionsUnavailable(true);
          setNorthKoreaRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isNorthKorea, northKoreaRegionsFc, northKoreaRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isKyrgyzstan || kyrgyzstanRegionsFc || kyrgyzstanRegionsUnavailable) return;
    loadKyrgyzstanRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setKyrgyzstanRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Kyrgyzstan map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setKyrgyzstanRegionsUnavailable(true);
          setKyrgyzstanRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isKyrgyzstan, kyrgyzstanRegionsFc, kyrgyzstanRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isTurkey || turkeyProvincesFc || turkeyProvincesUnavailable) return;
    loadTurkeyProvincesFeatureCollection()
      .then((loaded) => {
        if (active) setTurkeyProvincesFc(loaded);
      })
      .catch((err: unknown) => {
        // The Turkey map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setTurkeyProvincesUnavailable(true);
          setTurkeyProvincesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isTurkey, turkeyProvincesFc, turkeyProvincesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isNorway || norwayCountiesFc || norwayCountiesUnavailable) return;
    loadNorwayCountiesFeatureCollection()
      .then((loaded) => {
        if (active) setNorwayCountiesFc(loaded);
      })
      .catch((err: unknown) => {
        // The Norway map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setNorwayCountiesUnavailable(true);
          setNorwayCountiesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isNorway, norwayCountiesFc, norwayCountiesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isSweden || swedenCountiesFc || swedenCountiesUnavailable) return;
    loadSwedenCountiesFeatureCollection()
      .then((loaded) => {
        if (active) setSwedenCountiesFc(loaded);
      })
      .catch((err: unknown) => {
        // The Sweden map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setSwedenCountiesUnavailable(true);
          setSwedenCountiesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isSweden, swedenCountiesFc, swedenCountiesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isNetherlands || netherlandsProvincesFc || netherlandsProvincesUnavailable) return;
    loadNetherlandsProvincesFeatureCollection()
      .then((loaded) => {
        if (active) setNetherlandsProvincesFc(loaded);
      })
      .catch((err: unknown) => {
        // The Netherlands map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setNetherlandsProvincesUnavailable(true);
          setNetherlandsProvincesError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isNetherlands, netherlandsProvincesFc, netherlandsProvincesUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isNewZealand || newZealandRegionsFc || newZealandRegionsUnavailable) return;
    loadNewZealandRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setNewZealandRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The New Zealand map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setNewZealandRegionsUnavailable(true);
          setNewZealandRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isNewZealand, newZealandRegionsFc, newZealandRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isPoland || polandVoivodeshipsFc || polandVoivodeshipsUnavailable) return;
    loadPolandVoivodeshipsFeatureCollection()
      .then((loaded) => {
        if (active) setPolandVoivodeshipsFc(loaded);
      })
      .catch((err: unknown) => {
        // The Poland map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setPolandVoivodeshipsUnavailable(true);
          setPolandVoivodeshipsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isPoland, polandVoivodeshipsFc, polandVoivodeshipsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!isSouthAfrica || southAfricaRegionsFc || southAfricaRegionsUnavailable) return;
    loadSouthAfricaRegionsFeatureCollection()
      .then((loaded) => {
        if (active) setSouthAfricaRegionsFc(loaded);
      })
      .catch((err: unknown) => {
        // The South Africa map has nothing else to draw, so a failed fetch is a hard error.
        if (active) {
          setSouthAfricaRegionsUnavailable(true);
          setSouthAfricaRegionsError(
            err instanceof Error ? err.message : t('editor.geometry.loadFailed'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isSouthAfrica, southAfricaRegionsFc, southAfricaRegionsUnavailable]);

  useEffect(() => {
    let active = true;
    if (!(isLocalMap || isAllCounties) || isTerritoryMap || countiesFc || countiesUnavailable)
      return;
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
  }, [isLocalMap, isAllCounties, isTerritoryMap, countiesFc, countiesUnavailable]);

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

  const middleEastFc = useMemo(() => {
    if (!isMiddleEast || !fc) return null;
    return buildMiddleEastFeatureCollection(fc);
  }, [isMiddleEast, fc]);

  const oceaniaFc = useMemo(() => {
    if (!isOceania || !fc) return null;
    return buildOceaniaFeatureCollection(fc);
  }, [isOceania, fc]);

  const usCanadaFc = useMemo(() => {
    if (!isUsCanada) return null;
    return buildUsCanadaFeatureCollection(statesFc, subdivisionsFc);
  }, [isUsCanada, statesFc, subdivisionsFc]);

  const canadaFc = useMemo(() => {
    if (!isCanada) return null;
    return buildCanadaFeatureCollection(subdivisionsFc);
  }, [isCanada, subdivisionsFc]);

  const australiaFc = useMemo(() => {
    if (!isAustralia) return null;
    return buildAustraliaFeatureCollection(subdivisionsFc);
  }, [isAustralia, subdivisionsFc]);

  const ukFc = useMemo(() => {
    if (!isUk) return null;
    return buildUkFeatureCollection(subdivisionsFc);
  }, [isUk, subdivisionsFc]);

  const localFeatures = useMemo(() => {
    const source = isTerritoryMap ? territoriesFc : countiesFc;
    if (!source) return null;
    // The national map draws the whole shared collection; state maps filter by FIPS prefix.
    if (isAllCounties && !isTerritoryMap) return source;
    const stateCode = countyMap?.stateCode ?? null;
    if (!stateCode) return null;
    const features: Feature<Geometry, LocalRegionFeatureProperties>[] = [];
    for (const feature of source.features) {
      if (feature.properties.stateCode === stateCode) features.push(feature);
    }
    if (features.length === 0) return null;
    return {
      type: 'FeatureCollection',
      features,
    } satisfies FeatureCollection<Geometry, LocalRegionFeatureProperties>;
  }, [countyMap, isAllCounties, isTerritoryMap, countiesFc, territoriesFc]);

  const geometry = useMemo(() => {
    if (isAllCounties) {
      if (!localFeatures) return null;
      return projectCountyMapGeometry(localFeatures);
    }
    if (isLocalMap) {
      if (!localFeatures) return null;
      return isTerritoryMap
        ? projectTerritoryMapGeometry(localFeatures)
        : projectCountyMapGeometry(localFeatures);
    }
    if (isUsStates) {
      return statesFc ? projectUsMapGeometry(statesFc, fc, showUsTerritories) : null;
    }
    if (isUsHistory) {
      if (!usHistoryTopo) return null;
      // Each era collection carries its own state set and historic borders, and the
      // projection fits the era's states so early maps are centered on the colonies.
      const eraObject =
        usHistoryTopo.objects.eras[usHistoryEra ?? DEFAULT_US_HISTORY_ERA] ??
        usHistoryTopo.objects.eras[DEFAULT_US_HISTORY_ERA];
      const eraFc = feature(usHistoryTopo, eraObject) as unknown as FeatureCollection<
        Geometry,
        SubdivisionFeatureProperties
      >;
      // The era collection carries its states plus the era's territories (TER-XX); the
      // territories option decides whether those regions are drawn.
      const shownFc = showUsTerritories
        ? eraFc
        : {
            ...eraFc,
            features: eraFc.features.filter(
              (entry) =>
                !isUsHistoryTerritoryId(String(entry.id ?? entry.properties?.iso3 ?? '')),
            ),
          };
      return projectUsMapGeometry(shownFc, null, false);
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
    if (isCanada) {
      return canadaFc
        ? projectWorldGeometry(
            canadaFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            CANADA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isBrazil) {
      return brazilStatesFc
        ? projectWorldGeometry(
            brazilStatesFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            BRAZIL_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isArgentina) {
      return argentinaProvincesFc
        ? projectWorldGeometry(
            argentinaProvincesFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            ARGENTINA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isChina) {
      return chinaProvincesFc
        ? projectWorldGeometry(
            chinaProvincesFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            CHINA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isAustralia) {
      return australiaFc
        ? projectWorldGeometry(
            australiaFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            AUSTRALIA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isUk) {
      return ukFc
        ? projectWorldGeometry(
            ukFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            UK_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isMexico) {
      return mexicoStatesFc
        ? projectWorldGeometry(
            mexicoStatesFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            MEXICO_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isIndia) {
      return indiaStatesFc
        ? projectWorldGeometry(
            indiaStatesFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            INDIA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isRussia) {
      return russiaRegionsFc
        ? projectWorldGeometry(
            russiaRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            RUSSIA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isItaly) {
      return italyRegionsFc
        ? projectWorldGeometry(
            italyRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            ITALY_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isJapan) {
      return japanRegionsFc
        ? projectWorldGeometry(
            japanRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            JAPAN_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isSpain) {
      return spainRegionsFc
        ? projectWorldGeometry(
            spainRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            SPAIN_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isFrance) {
      return franceRegionsFc
        ? projectWorldGeometry(
            franceRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            FRANCE_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isChile) {
      return chileRegionsFc
        ? projectWorldGeometry(
            chileRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            CHILE_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isBahamas) {
      return bahamasRegionsFc
        ? projectWorldGeometry(
            bahamasRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            BAHAMAS_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isIndonesia) {
      return indonesiaRegionsFc
        ? projectWorldGeometry(
            indonesiaRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            INDONESIA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isBangladesh) {
      return bangladeshRegionsFc
        ? projectWorldGeometry(
            bangladeshRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            BANGLADESH_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isEgypt) {
      return egyptRegionsFc
        ? projectWorldGeometry(
            egyptRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            EGYPT_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isColombia) {
      return colombiaRegionsFc
        ? projectWorldGeometry(
            colombiaRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            COLOMBIA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isGermany) {
      return germanyRegionsFc
        ? projectWorldGeometry(
            germanyRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            GERMANY_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isUkraine) {
      return ukraineRegionsFc
        ? projectWorldGeometry(
            ukraineRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            UKRAINE_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isPakistan) {
      return pakistanRegionsFc
        ? projectWorldGeometry(
            pakistanRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            PAKISTAN_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isSouthKorea) {
      return southKoreaRegionsFc
        ? projectWorldGeometry(
            southKoreaRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            SOUTH_KOREA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isNorthKorea) {
      return northKoreaRegionsFc
        ? projectWorldGeometry(
            northKoreaRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            NORTH_KOREA_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isKyrgyzstan) {
      return kyrgyzstanRegionsFc
        ? projectWorldGeometry(
            kyrgyzstanRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            KYRGYZSTAN_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isTurkey) {
      return turkeyProvincesFc
        ? projectWorldGeometry(
            turkeyProvincesFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            TURKEY_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isNorway) {
      return norwayCountiesFc
        ? projectWorldGeometry(
            norwayCountiesFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            NORWAY_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isSweden) {
      return swedenCountiesFc
        ? projectWorldGeometry(
            swedenCountiesFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            SWEDEN_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isNetherlands) {
      return netherlandsProvincesFc
        ? projectWorldGeometry(
            netherlandsProvincesFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            NETHERLANDS_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isNewZealand) {
      return newZealandRegionsFc
        ? projectWorldGeometry(
            newZealandRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            NEW_ZEALAND_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isPoland) {
      return polandVoivodeshipsFc
        ? projectWorldGeometry(
            polandVoivodeshipsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            POLAND_PROJECT_OPTIONS,
          )
        : null;
    }
    if (isSouthAfrica) {
      return southAfricaRegionsFc
        ? projectWorldGeometry(
            southAfricaRegionsFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            SOUTH_AFRICA_PROJECT_OPTIONS,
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
    if (isMiddleEast) {
      return middleEastFc
        ? projectWorldGeometry(
            middleEastFc,
            projectionId,
            null,
            MAP_VIEWBOX_WIDTH,
            MAP_VIEWBOX_HEIGHT,
            MAP_PADDING,
            MIDDLE_EAST_PROJECT_OPTIONS,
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
    isAllCounties,
    isLocalMap,
    isTerritoryMap,
    isUsStates,
    isUsHistory,
    usHistoryEra,
    usHistoryTopo,
    isUsCanada,
    isCanada,
    isBrazil,
    isArgentina,
    isChina,
    isAustralia,
    isUk,
    isMexico,
    isIndia,
    isRussia,
    isItaly,
    isJapan,
    isFrance,
    isSpain,
    isChile,
    isBahamas,
    isIndonesia,
    isBangladesh,
    isEgypt,
    isColombia,
    isGermany,
    isUkraine,
    isPakistan,
    isSouthKorea,
    isNorthKorea,
    isKyrgyzstan,
    isTurkey,
    isNorway,
    isSweden,
    isNetherlands,
    isNewZealand,
    isPoland,
    isSouthAfrica,
    isEurope,
    isSouthAmerica,
    isNorthAmerica,
    isCaribbean,
    isAfrica,
    isAsia,
    isMiddleEast,
    isOceania,
    showUsTerritories,
    localFeatures,
    europeFc,
    southAmericaFc,
    northAmericaFc,
    caribbeanFc,
    africaFc,
    asiaFc,
    middleEastFc,
    oceaniaFc,
    usCanadaFc,
    canadaFc,
    brazilStatesFc,
    argentinaProvincesFc,
    chinaProvincesFc,
    australiaFc,
    ukFc,
    mexicoStatesFc,
    indiaStatesFc,
    russiaRegionsFc,
    italyRegionsFc,
    japanRegionsFc,
    spainRegionsFc,
    franceRegionsFc,
    chileRegionsFc,
    bahamasRegionsFc,
    indonesiaRegionsFc,
    bangladeshRegionsFc,
    egyptRegionsFc,
    colombiaRegionsFc,
    germanyRegionsFc,
    ukraineRegionsFc,
    pakistanRegionsFc,
    southKoreaRegionsFc,
    northKoreaRegionsFc,
    kyrgyzstanRegionsFc,
    turkeyProvincesFc,
    norwayCountiesFc,
    swedenCountiesFc,
    netherlandsProvincesFc,
    newZealandRegionsFc,
    polandVoivodeshipsFc,
    southAfricaRegionsFc,
    statesFc,
    fc,
    projectionId,
    subdivisionFeatures,
  ]);

  const loading = isAllCounties
    ? !localFeatures && !countiesUnavailable
    : isLocalMap
    ? isTerritoryMap
      ? !localFeatures && !territoriesUnavailable
      : !localFeatures && !countiesUnavailable
    : isUsStates
      ? (!statesFc && !statesUnavailable) || (showUsTerritories && !fc && !error)
      : isUsHistory
        ? !usHistoryTopo && !usHistoryUnavailable
      : isUsCanada
        ? (!statesFc && !statesUnavailable) ||
          (!subdivisionsFc && !subdivisionsUnavailable)
        : isCanada
          ? !subdivisionsFc && !subdivisionsUnavailable
          : isBrazil
            ? !brazilStatesFc && !brazilStatesUnavailable
            : isArgentina
              ? !argentinaProvincesFc && !argentinaProvincesUnavailable
              : isChina
                ? !chinaProvincesFc && !chinaProvincesUnavailable
                : isAustralia
                  ? !subdivisionsFc && !subdivisionsUnavailable
                  : isUk
                    ? !subdivisionsFc && !subdivisionsUnavailable
                  : isMexico
                    ? !mexicoStatesFc && !mexicoStatesUnavailable
                  : isIndia
                    ? !indiaStatesFc && !indiaStatesUnavailable
                  : isRussia
                    ? !russiaRegionsFc && !russiaRegionsUnavailable
                  : isItaly
                    ? !italyRegionsFc && !italyRegionsUnavailable
                  : isJapan
                    ? !japanRegionsFc && !japanRegionsUnavailable
                  : isSpain
                    ? !spainRegionsFc && !spainRegionsUnavailable
                  : isFrance
                    ? !franceRegionsFc && !franceRegionsUnavailable
                  : isChile
                    ? !chileRegionsFc && !chileRegionsUnavailable
                  : isBahamas
                    ? !bahamasRegionsFc && !bahamasRegionsUnavailable
                  : isIndonesia
                    ? !indonesiaRegionsFc && !indonesiaRegionsUnavailable
                  : isBangladesh
                    ? !bangladeshRegionsFc && !bangladeshRegionsUnavailable
                  : isEgypt
                    ? !egyptRegionsFc && !egyptRegionsUnavailable
                  : isColombia
                    ? !colombiaRegionsFc && !colombiaRegionsUnavailable
                  : isGermany
                    ? !germanyRegionsFc && !germanyRegionsUnavailable
                  : isUkraine
                    ? !ukraineRegionsFc && !ukraineRegionsUnavailable
                  : isPakistan
                    ? !pakistanRegionsFc && !pakistanRegionsUnavailable
                  : isSouthKorea
                    ? !southKoreaRegionsFc && !southKoreaRegionsUnavailable
                  : isNorthKorea
                    ? !northKoreaRegionsFc && !northKoreaRegionsUnavailable
                  : isKyrgyzstan
                    ? !kyrgyzstanRegionsFc && !kyrgyzstanRegionsUnavailable
                  : isTurkey
                    ? !turkeyProvincesFc && !turkeyProvincesUnavailable
                  : isNorway
                    ? !norwayCountiesFc && !norwayCountiesUnavailable
                  : isSweden
                    ? !swedenCountiesFc && !swedenCountiesUnavailable
                  : isNetherlands
                    ? !netherlandsProvincesFc && !netherlandsProvincesUnavailable
                  : isNewZealand
                    ? !newZealandRegionsFc && !newZealandRegionsUnavailable
                  : isPoland
                    ? !polandVoivodeshipsFc && !polandVoivodeshipsUnavailable
                  : isSouthAfrica
                    ? !southAfricaRegionsFc && !southAfricaRegionsUnavailable
                  : !geometry ||
          (needsUsStates && !statesFc && !statesUnavailable) ||
          (needsSubdivisions && !subdivisionsFc && !subdivisionsUnavailable);
  return {
    geometry,
    featureCollection:
      isUsStates || isUsHistory || isUsCanada || isLocalMap || isAllCounties ? null : fc,
    loading,
    error: isAllCounties
      ? countiesError
      : isLocalMap
      ? isTerritoryMap
        ? territoriesError
        : countiesError
      : isUsStates
        ? statesError
        : isUsHistory
          ? usHistoryError
        : isUsCanada
          ? (statesError ?? subdivisionsError ?? error)
          : isCanada
            ? subdivisionsError
            : isBrazil
              ? brazilStatesError
              : isArgentina
                ? argentinaProvincesError
                : isChina
                  ? chinaProvincesError
                  : isAustralia
                    ? subdivisionsError
                    : isUk
                      ? subdivisionsError
                      : isMexico
                        ? mexicoStatesError
                        : isIndia
                          ? indiaStatesError
                          : isRussia
                            ? russiaRegionsError
                          : isItaly
                            ? italyRegionsError
                          : isJapan
                            ? japanRegionsError
                          : isSpain
                            ? spainRegionsError
                          : isFrance
                            ? franceRegionsError
                          : isChile
                            ? chileRegionsError
                          : isBahamas
                            ? bahamasRegionsError
                          : isIndonesia
                            ? indonesiaRegionsError
                          : isBangladesh
                            ? bangladeshRegionsError
                          : isEgypt
                            ? egyptRegionsError
                          : isColombia
                            ? colombiaRegionsError
                          : isGermany
                            ? germanyRegionsError
                          : isUkraine
                            ? ukraineRegionsError
                          : isPakistan
                            ? pakistanRegionsError
                          : isSouthKorea
                            ? southKoreaRegionsError
                          : isNorthKorea
                            ? northKoreaRegionsError
                          : isKyrgyzstan
                            ? kyrgyzstanRegionsError
                          : isTurkey
                            ? turkeyProvincesError
                          : isNorway
                            ? norwayCountiesError
                          : isSweden
                            ? swedenCountiesError
                          : isNetherlands
                            ? netherlandsProvincesError
                          : isNewZealand
                            ? newZealandRegionsError
                          : isPoland
                            ? polandVoivodeshipsError
                          : isSouthAfrica
                            ? southAfricaRegionsError
                    : error,
  };
}
