import type { BaseMapId } from '../lib/contract/mapContract';
import { t, type MessageKey } from '../i18n';

/**
 * County-level base maps. The 50 state maps each render a single state's counties;
 * `us_counties` is the national map that reuses the same topology with all of them.
 */
export type CountyBaseMapId =
  | 'us_counties'
  | 'us_counties_ak'
  | 'us_counties_al'
  | 'us_counties_az'
  | 'us_counties_ar'
  | 'us_counties_ca'
  | 'us_counties_co'
  | 'us_counties_ct'
  | 'us_counties_de'
  | 'us_counties_fl'
  | 'us_counties_ga'
  | 'us_counties_hi'
  | 'us_counties_id'
  | 'us_counties_il'
  | 'us_counties_in'
  | 'us_counties_ia'
  | 'us_counties_ks'
  | 'us_counties_ky'
  | 'us_counties_la'
  | 'us_counties_me'
  | 'us_counties_md'
  | 'us_counties_ma'
  | 'us_counties_mi'
  | 'us_counties_mn'
  | 'us_counties_ms'
  | 'us_counties_mo'
  | 'us_counties_mt'
  | 'us_counties_ne'
  | 'us_counties_nv'
  | 'us_counties_nh'
  | 'us_counties_nj'
  | 'us_counties_nm'
  | 'us_counties_ny'
  | 'us_counties_nc'
  | 'us_counties_nd'
  | 'us_counties_oh'
  | 'us_counties_ok'
  | 'us_counties_or'
  | 'us_counties_pa'
  | 'us_counties_ri'
  | 'us_counties_sc'
  | 'us_counties_sd'
  | 'us_counties_tn'
  | 'us_counties_tx'
  | 'us_counties_ut'
  | 'us_counties_vt'
  | 'us_counties_va'
  | 'us_counties_wa'
  | 'us_counties_wv'
  | 'us_counties_wi'
  | 'us_counties_wy'
  | 'us_territories_pr'
  | 'us_territories_gu'
  | 'us_territories_as'
  | 'us_territories_vi'
  | 'us_territories_mp';

export type CountyStateCode =
  | 'AK'
  | 'AL'
  | 'AZ'
  | 'AR'
  | 'CA'
  | 'CO'
  | 'CT'
  | 'DE'
  | 'FL'
  | 'GA'
  | 'HI'
  | 'ID'
  | 'IL'
  | 'IN'
  | 'IA'
  | 'KS'
  | 'KY'
  | 'LA'
  | 'ME'
  | 'MD'
  | 'MA'
  | 'MI'
  | 'MN'
  | 'MS'
  | 'MO'
  | 'MT'
  | 'NE'
  | 'NV'
  | 'NH'
  | 'NJ'
  | 'NM'
  | 'NY'
  | 'NC'
  | 'ND'
  | 'OH'
  | 'OK'
  | 'OR'
  | 'PA'
  | 'RI'
  | 'SC'
  | 'SD'
  | 'TN'
  | 'TX'
  | 'UT'
  | 'VT'
  | 'VA'
  | 'WA'
  | 'WV'
  | 'WI'
  | 'WY'
  | 'PR'
  | 'GU'
  | 'AS'
  | 'VI'
  | 'MP';

/** Louisiana paints parishes, Alaska boroughs/census areas, territories their subdivisions. */
export type CountyRegionKind =
  | 'county'
  | 'parish'
  | 'borough'
  | 'municipio'
  | 'municipality'
  | 'island';

export interface RegionKindCopy {
  countKey: MessageKey;
  scopeKey: MessageKey;
  titleKey: MessageKey;
  subtitleKey: MessageKey;
  nameToggleKey: MessageKey;
}

const REGION_KIND_COPY: Readonly<Record<CountyRegionKind, RegionKindCopy>> = {
  county: {
    countKey: 'maps.counties.countyCount',
    scopeKey: 'ai.form.scopeCounties',
    titleKey: 'editor.defaults.countyTitle',
    subtitleKey: 'editor.defaults.countySubtitle',
    nameToggleKey: 'editor.style.toggleShowCountyNames',
  },
  parish: {
    countKey: 'maps.counties.parishCount',
    scopeKey: 'ai.form.scopeParishes',
    titleKey: 'editor.defaults.parishTitle',
    subtitleKey: 'editor.defaults.parishSubtitle',
    nameToggleKey: 'editor.style.toggleShowParishNames',
  },
  borough: {
    countKey: 'maps.counties.boroughCount',
    scopeKey: 'ai.form.scopeBoroughs',
    titleKey: 'editor.defaults.boroughTitle',
    subtitleKey: 'editor.defaults.boroughSubtitle',
    nameToggleKey: 'editor.style.toggleShowBoroughNames',
  },
  municipio: {
    countKey: 'maps.counties.municipioCount',
    scopeKey: 'ai.form.scopeMunicipios',
    titleKey: 'editor.defaults.municipioTitle',
    subtitleKey: 'editor.defaults.municipioSubtitle',
    nameToggleKey: 'editor.style.toggleShowMunicipioNames',
  },
  municipality: {
    countKey: 'maps.counties.municipalityCount',
    scopeKey: 'ai.form.scopeMunicipalities',
    titleKey: 'editor.defaults.municipalityTitle',
    subtitleKey: 'editor.defaults.municipalitySubtitle',
    nameToggleKey: 'editor.style.toggleShowMunicipalityNames',
  },
  island: {
    countKey: 'maps.counties.islandCount',
    scopeKey: 'ai.form.scopeIslands',
    titleKey: 'editor.defaults.islandTitle',
    subtitleKey: 'editor.defaults.islandSubtitle',
    nameToggleKey: 'editor.style.toggleShowIslandNames',
  },
};

export interface CountyMapDefinition {
  baseMap: CountyBaseMapId;
  stateCode: CountyStateCode;
  /** Number of counties in the state; matches the generated TopoJSON asset. */
  countyCount: number;
  /** Defaults to 'county'; Louisiana uses 'parish' and Alaska uses 'borough'. */
  regionKind?: CountyRegionKind;
  nameKey: MessageKey;
  descriptionKey: MessageKey;
}

export const COUNTY_MAPS: readonly CountyMapDefinition[] = [
  {
    baseMap: 'us_counties_ak',
    stateCode: 'AK',
    countyCount: 29,
    regionKind: 'borough',
    nameKey: 'maps.counties.akName',
    descriptionKey: 'maps.counties.akDescription',
  },
  {
    baseMap: 'us_counties_al',
    stateCode: 'AL',
    countyCount: 67,
    nameKey: 'maps.counties.alName',
    descriptionKey: 'maps.counties.alDescription',
  },
  {
    baseMap: 'us_counties_az',
    stateCode: 'AZ',
    countyCount: 15,
    nameKey: 'maps.counties.azName',
    descriptionKey: 'maps.counties.azDescription',
  },
  {
    baseMap: 'us_counties_ar',
    stateCode: 'AR',
    countyCount: 75,
    nameKey: 'maps.counties.arName',
    descriptionKey: 'maps.counties.arDescription',
  },
  {
    baseMap: 'us_counties_ca',
    stateCode: 'CA',
    countyCount: 58,
    nameKey: 'maps.counties.caName',
    descriptionKey: 'maps.counties.caDescription',
  },
  {
    baseMap: 'us_counties_co',
    stateCode: 'CO',
    countyCount: 64,
    nameKey: 'maps.counties.coName',
    descriptionKey: 'maps.counties.coDescription',
  },
  {
    baseMap: 'us_counties_ct',
    stateCode: 'CT',
    countyCount: 8,
    nameKey: 'maps.counties.ctName',
    descriptionKey: 'maps.counties.ctDescription',
  },
  {
    baseMap: 'us_counties_de',
    stateCode: 'DE',
    countyCount: 3,
    nameKey: 'maps.counties.deName',
    descriptionKey: 'maps.counties.deDescription',
  },
  {
    baseMap: 'us_counties_fl',
    stateCode: 'FL',
    countyCount: 67,
    nameKey: 'maps.counties.flName',
    descriptionKey: 'maps.counties.flDescription',
  },
  {
    baseMap: 'us_counties_ga',
    stateCode: 'GA',
    countyCount: 159,
    nameKey: 'maps.counties.gaName',
    descriptionKey: 'maps.counties.gaDescription',
  },
  {
    baseMap: 'us_counties_hi',
    stateCode: 'HI',
    countyCount: 5,
    nameKey: 'maps.counties.hiName',
    descriptionKey: 'maps.counties.hiDescription',
  },
  {
    baseMap: 'us_counties_id',
    stateCode: 'ID',
    countyCount: 44,
    nameKey: 'maps.counties.idName',
    descriptionKey: 'maps.counties.idDescription',
  },
  {
    baseMap: 'us_counties_il',
    stateCode: 'IL',
    countyCount: 102,
    nameKey: 'maps.counties.ilName',
    descriptionKey: 'maps.counties.ilDescription',
  },
  {
    baseMap: 'us_counties_in',
    stateCode: 'IN',
    countyCount: 92,
    nameKey: 'maps.counties.inName',
    descriptionKey: 'maps.counties.inDescription',
  },
  {
    baseMap: 'us_counties_ia',
    stateCode: 'IA',
    countyCount: 99,
    nameKey: 'maps.counties.iaName',
    descriptionKey: 'maps.counties.iaDescription',
  },
  {
    baseMap: 'us_counties_ks',
    stateCode: 'KS',
    countyCount: 105,
    nameKey: 'maps.counties.ksName',
    descriptionKey: 'maps.counties.ksDescription',
  },
  {
    baseMap: 'us_counties_ky',
    stateCode: 'KY',
    countyCount: 120,
    nameKey: 'maps.counties.kyName',
    descriptionKey: 'maps.counties.kyDescription',
  },
  {
    baseMap: 'us_counties_la',
    stateCode: 'LA',
    countyCount: 64,
    regionKind: 'parish',
    nameKey: 'maps.counties.laName',
    descriptionKey: 'maps.counties.laDescription',
  },
  {
    baseMap: 'us_counties_me',
    stateCode: 'ME',
    countyCount: 16,
    nameKey: 'maps.counties.meName',
    descriptionKey: 'maps.counties.meDescription',
  },
  {
    baseMap: 'us_counties_md',
    stateCode: 'MD',
    countyCount: 24,
    nameKey: 'maps.counties.mdName',
    descriptionKey: 'maps.counties.mdDescription',
  },
  {
    baseMap: 'us_counties_ma',
    stateCode: 'MA',
    countyCount: 14,
    nameKey: 'maps.counties.maName',
    descriptionKey: 'maps.counties.maDescription',
  },
  {
    baseMap: 'us_counties_mi',
    stateCode: 'MI',
    countyCount: 83,
    nameKey: 'maps.counties.miName',
    descriptionKey: 'maps.counties.miDescription',
  },
  {
    baseMap: 'us_counties_mn',
    stateCode: 'MN',
    countyCount: 87,
    nameKey: 'maps.counties.mnName',
    descriptionKey: 'maps.counties.mnDescription',
  },
  {
    baseMap: 'us_counties_ms',
    stateCode: 'MS',
    countyCount: 82,
    nameKey: 'maps.counties.msName',
    descriptionKey: 'maps.counties.msDescription',
  },
  {
    baseMap: 'us_counties_mo',
    stateCode: 'MO',
    countyCount: 115,
    nameKey: 'maps.counties.moName',
    descriptionKey: 'maps.counties.moDescription',
  },
  {
    baseMap: 'us_counties_mt',
    stateCode: 'MT',
    countyCount: 56,
    nameKey: 'maps.counties.mtName',
    descriptionKey: 'maps.counties.mtDescription',
  },
  {
    baseMap: 'us_counties_ne',
    stateCode: 'NE',
    countyCount: 93,
    nameKey: 'maps.counties.neName',
    descriptionKey: 'maps.counties.neDescription',
  },
  {
    baseMap: 'us_counties_nv',
    stateCode: 'NV',
    countyCount: 17,
    nameKey: 'maps.counties.nvName',
    descriptionKey: 'maps.counties.nvDescription',
  },
  {
    baseMap: 'us_counties_nh',
    stateCode: 'NH',
    countyCount: 10,
    nameKey: 'maps.counties.nhName',
    descriptionKey: 'maps.counties.nhDescription',
  },
  {
    baseMap: 'us_counties_nj',
    stateCode: 'NJ',
    countyCount: 21,
    nameKey: 'maps.counties.njName',
    descriptionKey: 'maps.counties.njDescription',
  },
  {
    baseMap: 'us_counties_nm',
    stateCode: 'NM',
    countyCount: 33,
    nameKey: 'maps.counties.nmName',
    descriptionKey: 'maps.counties.nmDescription',
  },
  {
    baseMap: 'us_counties_ny',
    stateCode: 'NY',
    countyCount: 62,
    nameKey: 'maps.counties.nyName',
    descriptionKey: 'maps.counties.nyDescription',
  },
  {
    baseMap: 'us_counties_nc',
    stateCode: 'NC',
    countyCount: 100,
    nameKey: 'maps.counties.ncName',
    descriptionKey: 'maps.counties.ncDescription',
  },
  {
    baseMap: 'us_counties_nd',
    stateCode: 'ND',
    countyCount: 53,
    nameKey: 'maps.counties.ndName',
    descriptionKey: 'maps.counties.ndDescription',
  },
  {
    baseMap: 'us_counties_oh',
    stateCode: 'OH',
    countyCount: 88,
    nameKey: 'maps.counties.ohName',
    descriptionKey: 'maps.counties.ohDescription',
  },
  {
    baseMap: 'us_counties_ok',
    stateCode: 'OK',
    countyCount: 77,
    nameKey: 'maps.counties.okName',
    descriptionKey: 'maps.counties.okDescription',
  },
  {
    baseMap: 'us_counties_or',
    stateCode: 'OR',
    countyCount: 36,
    nameKey: 'maps.counties.orName',
    descriptionKey: 'maps.counties.orDescription',
  },
  {
    baseMap: 'us_counties_pa',
    stateCode: 'PA',
    countyCount: 67,
    nameKey: 'maps.counties.paName',
    descriptionKey: 'maps.counties.paDescription',
  },
  {
    baseMap: 'us_counties_ri',
    stateCode: 'RI',
    countyCount: 5,
    nameKey: 'maps.counties.riName',
    descriptionKey: 'maps.counties.riDescription',
  },
  {
    baseMap: 'us_counties_sc',
    stateCode: 'SC',
    countyCount: 46,
    nameKey: 'maps.counties.scName',
    descriptionKey: 'maps.counties.scDescription',
  },
  {
    baseMap: 'us_counties_sd',
    stateCode: 'SD',
    countyCount: 66,
    nameKey: 'maps.counties.sdName',
    descriptionKey: 'maps.counties.sdDescription',
  },
  {
    baseMap: 'us_counties_tn',
    stateCode: 'TN',
    countyCount: 95,
    nameKey: 'maps.counties.tnName',
    descriptionKey: 'maps.counties.tnDescription',
  },
  {
    baseMap: 'us_counties_tx',
    stateCode: 'TX',
    countyCount: 254,
    nameKey: 'maps.counties.txName',
    descriptionKey: 'maps.counties.txDescription',
  },
  {
    baseMap: 'us_counties_ut',
    stateCode: 'UT',
    countyCount: 29,
    nameKey: 'maps.counties.utName',
    descriptionKey: 'maps.counties.utDescription',
  },
  {
    baseMap: 'us_counties_vt',
    stateCode: 'VT',
    countyCount: 14,
    nameKey: 'maps.counties.vtName',
    descriptionKey: 'maps.counties.vtDescription',
  },
  {
    baseMap: 'us_counties_va',
    stateCode: 'VA',
    countyCount: 132,
    nameKey: 'maps.counties.vaName',
    descriptionKey: 'maps.counties.vaDescription',
  },
  {
    baseMap: 'us_counties_wa',
    stateCode: 'WA',
    countyCount: 39,
    nameKey: 'maps.counties.waName',
    descriptionKey: 'maps.counties.waDescription',
  },
  {
    baseMap: 'us_counties_wv',
    stateCode: 'WV',
    countyCount: 55,
    nameKey: 'maps.counties.wvName',
    descriptionKey: 'maps.counties.wvDescription',
  },
  {
    baseMap: 'us_counties_wi',
    stateCode: 'WI',
    countyCount: 72,
    nameKey: 'maps.counties.wiName',
    descriptionKey: 'maps.counties.wiDescription',
  },
  {
    baseMap: 'us_counties_wy',
    stateCode: 'WY',
    countyCount: 23,
    nameKey: 'maps.counties.wyName',
    descriptionKey: 'maps.counties.wyDescription',
  },
];

export function isCountyBaseMap(baseMap: BaseMapId): baseMap is CountyBaseMapId {
  return baseMap === 'us_counties' || countyMapForBaseMap(baseMap) !== null;
}

/** Territory subdivision maps share the county-level editor machinery. */
export const TERRITORY_MAPS: readonly CountyMapDefinition[] = [
  {
    baseMap: 'us_territories_pr',
    stateCode: 'PR',
    countyCount: 78,
    regionKind: 'municipio',
    nameKey: 'maps.territories.prName',
    descriptionKey: 'maps.territories.prDescription',
  },
  {
    baseMap: 'us_territories_gu',
    stateCode: 'GU',
    countyCount: 19,
    regionKind: 'municipality',
    nameKey: 'maps.territories.guName',
    descriptionKey: 'maps.territories.guDescription',
  },
  {
    baseMap: 'us_territories_as',
    stateCode: 'AS',
    countyCount: 16,
    regionKind: 'county',
    nameKey: 'maps.territories.asName',
    descriptionKey: 'maps.territories.asDescription',
  },
  {
    baseMap: 'us_territories_vi',
    stateCode: 'VI',
    countyCount: 3,
    regionKind: 'island',
    nameKey: 'maps.territories.viName',
    descriptionKey: 'maps.territories.viDescription',
  },
  {
    baseMap: 'us_territories_mp',
    stateCode: 'MP',
    countyCount: 4,
    regionKind: 'municipality',
    nameKey: 'maps.territories.mpName',
    descriptionKey: 'maps.territories.mpDescription',
  },
];

export function territoryMapForBaseMap(baseMap: BaseMapId): CountyMapDefinition | null {
  return TERRITORY_MAPS.find((map) => map.baseMap === baseMap) ?? null;
}

export function isTerritoryBaseMap(baseMap: BaseMapId): boolean {
  return territoryMapForBaseMap(baseMap) !== null;
}

/**
 * The national map reuses the one shared county topology; its region total is the sum of
 * every state map's counties (3,140). Mirrored by the backend county registry.
 */
export const US_COUNTY_TOTAL = 3140;

/** True for any state county map, the national county map, or a territory map id. */
export function isLocalBaseMapId(value: string): boolean {
  return (
    value === 'us_counties' ||
    COUNTY_MAPS.some((map) => map.baseMap === value) ||
    TERRITORY_MAPS.some((map) => map.baseMap === value)
  );
}

export function countyMapForBaseMap(baseMap: BaseMapId): CountyMapDefinition | null {
  return (
    COUNTY_MAPS.find((map) => map.baseMap === baseMap) ?? territoryMapForBaseMap(baseMap)
  );
}

/** Display name of the state a county map covers, e.g. "South Carolina". */
export function countyStateName(baseMap: BaseMapId): string {
  if (baseMap === 'us_counties') return t('maps.counties.allName');
  const map = countyMapForBaseMap(baseMap);
  return map ? t(map.nameKey) : '';
}

/** Number of paintable regions on a county map, or 0 for every other base map. */
export function countyRegionCount(baseMap: BaseMapId): number {
  if (baseMap === 'us_counties') return US_COUNTY_TOTAL;
  return countyMapForBaseMap(baseMap)?.countyCount ?? 0;
}

/** Counties by default; Louisiana uses parishes and Alaska boroughs/census areas. */
export function countyRegionKind(baseMap: BaseMapId): CountyRegionKind {
  return countyMapForBaseMap(baseMap)?.regionKind ?? 'county';
}

/** The i18n keys that follow this map's region vocabulary. */
export function countyRegionCopy(baseMap: BaseMapId): RegionKindCopy {
  return REGION_KIND_COPY[countyRegionKind(baseMap)];
}
