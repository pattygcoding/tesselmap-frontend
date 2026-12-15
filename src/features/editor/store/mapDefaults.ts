import type { BaseMapId, CanonicalMapDocument } from '../../../lib/contract/mapContract';
import {
  SUBDIVISION_KEYS,
  type SubdivisionFlags,
} from '../../../lib/subdivisions';
import {
  countyMapForBaseMap,
  countyRegionCopy,
  countyStateName,
  isCountyBaseMap,
  isTerritoryBaseMap,
} from '../../../geo/usCounties';
import { t } from '../../../i18n';

export const PRESET_PALETTE = [
  '#00853E',
  '#DC2626',
  '#16A34A',
  '#D97706',
  '#7C3AED',
  '#0891B2',
  '#DB2777',
  '#4F46E5',
  '#0D9488',
  '#EA580C',
  '#65A30D',
  '#64748B',
];

export const HISTORY_LIMIT = 50;

/**
 * Default values stored in drafts created before the United States map was renamed. They are
 * never rendered; `loadSavedDocument` compares against them once to adopt the new defaults.
 */
const LEGACY_US_DEFAULT_TITLE = 'Untitled US Map';
const LEGACY_US_DEFAULT_SUBTITLE = 'Click any state to color it';

/** Each base map keeps its own draft so switching map types never overwrites the other. */
const STORAGE_KEY_BY_BASE_MAP: Record<BaseMapId, string> = {
  world: 'tesselmap:world-draft:v1',
  us_states: 'tesselmap:us-states-draft:v1',
  us_canada: 'tesselmap:us-canada-draft:v1',
  canada: 'tesselmap:canada-draft:v1',
  brazil: 'tesselmap:brazil-draft:v1',
  argentina: 'tesselmap:argentina-draft:v1',
  china: 'tesselmap:china-draft:v1',
  australia: 'tesselmap:australia-draft:v1',
  uk: 'tesselmap:uk-draft:v1',
  mexico: 'tesselmap:mexico-draft:v1',
  india: 'tesselmap:india-draft:v1',
  russia: 'tesselmap:russia-draft:v1',
  italy: 'tesselmap:italy-draft:v1',
  japan: 'tesselmap:japan-draft:v1',
  south_africa: 'tesselmap:south-africa-draft:v1',
  europe: 'tesselmap:europe-draft:v1',
  south_america: 'tesselmap:south-america-draft:v1',
  north_america: 'tesselmap:north-america-draft:v1',
  caribbean: 'tesselmap:caribbean-draft:v1',
  africa: 'tesselmap:africa-draft:v1',
  asia: 'tesselmap:asia-draft:v1',
  middle_east: 'tesselmap:middle-east-draft:v1',
  oceania: 'tesselmap:oceania-draft:v1',
  us_counties: 'tesselmap:us-counties-draft:v1',
  us_counties_ak: 'tesselmap:us-counties-ak-draft:v1',
  us_counties_al: 'tesselmap:us-counties-al-draft:v1',
  us_counties_az: 'tesselmap:us-counties-az-draft:v1',
  us_counties_ar: 'tesselmap:us-counties-ar-draft:v1',
  us_counties_ca: 'tesselmap:us-counties-ca-draft:v1',
  us_counties_co: 'tesselmap:us-counties-co-draft:v1',
  us_counties_ct: 'tesselmap:us-counties-ct-draft:v1',
  us_counties_de: 'tesselmap:us-counties-de-draft:v1',
  us_counties_fl: 'tesselmap:us-counties-fl-draft:v1',
  us_counties_ga: 'tesselmap:us-counties-ga-draft:v1',
  us_counties_hi: 'tesselmap:us-counties-hi-draft:v1',
  us_counties_id: 'tesselmap:us-counties-id-draft:v1',
  us_counties_il: 'tesselmap:us-counties-il-draft:v1',
  us_counties_in: 'tesselmap:us-counties-in-draft:v1',
  us_counties_ia: 'tesselmap:us-counties-ia-draft:v1',
  us_counties_ks: 'tesselmap:us-counties-ks-draft:v1',
  us_counties_ky: 'tesselmap:us-counties-ky-draft:v1',
  us_counties_la: 'tesselmap:us-counties-la-draft:v1',
  us_counties_me: 'tesselmap:us-counties-me-draft:v1',
  us_counties_md: 'tesselmap:us-counties-md-draft:v1',
  us_counties_ma: 'tesselmap:us-counties-ma-draft:v1',
  us_counties_mi: 'tesselmap:us-counties-mi-draft:v1',
  us_counties_mn: 'tesselmap:us-counties-mn-draft:v1',
  us_counties_ms: 'tesselmap:us-counties-ms-draft:v1',
  us_counties_mo: 'tesselmap:us-counties-mo-draft:v1',
  us_counties_mt: 'tesselmap:us-counties-mt-draft:v1',
  us_counties_ne: 'tesselmap:us-counties-ne-draft:v1',
  us_counties_nv: 'tesselmap:us-counties-nv-draft:v1',
  us_counties_nh: 'tesselmap:us-counties-nh-draft:v1',
  us_counties_nj: 'tesselmap:us-counties-nj-draft:v1',
  us_counties_nm: 'tesselmap:us-counties-nm-draft:v1',
  us_counties_ny: 'tesselmap:us-counties-ny-draft:v1',
  us_counties_nc: 'tesselmap:us-counties-nc-draft:v1',
  us_counties_nd: 'tesselmap:us-counties-nd-draft:v1',
  us_counties_oh: 'tesselmap:us-counties-oh-draft:v1',
  us_counties_ok: 'tesselmap:us-counties-ok-draft:v1',
  us_counties_or: 'tesselmap:us-counties-or-draft:v1',
  us_counties_pa: 'tesselmap:us-counties-pa-draft:v1',
  us_counties_ri: 'tesselmap:us-counties-ri-draft:v1',
  us_counties_sc: 'tesselmap:us-counties-sc-draft:v1',
  us_counties_sd: 'tesselmap:us-counties-sd-draft:v1',
  us_counties_tn: 'tesselmap:us-counties-tn-draft:v1',
  us_counties_tx: 'tesselmap:us-counties-tx-draft:v1',
  us_counties_ut: 'tesselmap:us-counties-ut-draft:v1',
  us_counties_vt: 'tesselmap:us-counties-vt-draft:v1',
  us_counties_va: 'tesselmap:us-counties-va-draft:v1',
  us_counties_wa: 'tesselmap:us-counties-wa-draft:v1',
  us_counties_wv: 'tesselmap:us-counties-wv-draft:v1',
  us_counties_wi: 'tesselmap:us-counties-wi-draft:v1',
  us_counties_wy: 'tesselmap:us-counties-wy-draft:v1',
  us_territories_pr: 'tesselmap:us-territories-pr-draft:v1',
  us_territories_gu: 'tesselmap:us-territories-gu-draft:v1',
  us_territories_as: 'tesselmap:us-territories-as-draft:v1',
  us_territories_vi: 'tesselmap:us-territories-vi-draft:v1',
  us_territories_mp: 'tesselmap:us-territories-mp-draft:v1',
};

export function normalizeHex(hex: string, fallback = '#00853E'): string {
  const clean = hex.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(clean)) return clean;
  if (/^#[0-9A-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return fallback;
}

export function createDefaultMapDocument(baseMap: BaseMapId = 'world'): CanonicalMapDocument {
  const isUsStates = baseMap === 'us_states';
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
  const isCounty = countyMap !== null;
  /** The national county map has no single state but shares the county defaults. */
  const isAllCounties = baseMap === 'us_counties';
  const countyCopy = countyMap ? countyRegionCopy(baseMap) : null;
  const title = isAllCounties
    ? t('editor.defaults.allCountiesTitle')
    : countyCopy
    ? t(countyCopy.titleKey, { state: countyStateName(baseMap) })
    : t(
        isUsStates
          ? 'editor.defaults.usTitle'
          : isUsCanada
            ? 'editor.defaults.usCanadaTitle'
            : isCanada
              ? 'editor.defaults.canadaTitle'
              : isBrazil
                ? 'editor.defaults.brazilTitle'
                : isArgentina
                  ? 'editor.defaults.argentinaTitle'
                  : isChina
                    ? 'editor.defaults.chinaTitle'
                    : isAustralia
                      ? 'editor.defaults.australiaTitle'
                      : isUk
                        ? 'editor.defaults.ukTitle'
                        : isMexico
                          ? 'editor.defaults.mexicoTitle'
                          : isIndia
                            ? 'editor.defaults.indiaTitle'
                            : isRussia
                              ? 'editor.defaults.russiaTitle'
                              : isItaly
                                ? 'editor.defaults.italyTitle'
                                : isJapan
                                  ? 'editor.defaults.japanTitle'
                                  : isSouthAfrica
                                    ? 'editor.defaults.southAfricaTitle'
                  : isEurope
              ? 'editor.defaults.europeTitle'
              : isSouthAmerica
                ? 'editor.defaults.southAmericaTitle'
                : isNorthAmerica
                  ? 'editor.defaults.northAmericaTitle'
                  : isCaribbean
                    ? 'editor.defaults.caribbeanTitle'
                    : isAfrica
                      ? 'editor.defaults.africaTitle'
                      : isAsia
                        ? 'editor.defaults.asiaTitle'
                        : isMiddleEast
                          ? 'editor.defaults.middleEastTitle'
                          : isOceania
                            ? 'editor.defaults.oceaniaTitle'
                            : 'editor.defaults.title',
      );
  const subtitle = isAllCounties
    ? t('editor.defaults.allCountiesSubtitle')
    : countyCopy
    ? t(countyCopy.subtitleKey)
    : t(
        isUsStates
          ? 'editor.defaults.usSubtitle'
          : isUsCanada
            ? 'editor.defaults.usCanadaSubtitle'
            : isCanada
              ? 'editor.defaults.canadaSubtitle'
              : isBrazil
                ? 'editor.defaults.brazilSubtitle'
                : isArgentina
                  ? 'editor.defaults.argentinaSubtitle'
                  : isChina
                    ? 'editor.defaults.chinaSubtitle'
                    : isAustralia
                      ? 'editor.defaults.australiaSubtitle'
                      : isUk
                        ? 'editor.defaults.ukSubtitle'
                        : isMexico
                          ? 'editor.defaults.mexicoSubtitle'
                          : isIndia
                            ? 'editor.defaults.indiaSubtitle'
                            : isRussia
                              ? 'editor.defaults.russiaSubtitle'
                              : isItaly
                                ? 'editor.defaults.italySubtitle'
                              : isJapan
                                ? 'editor.defaults.japanSubtitle'
                                : isSouthAfrica
                                  ? 'editor.defaults.southAfricaSubtitle'
                : isEurope
              ? 'editor.defaults.europeSubtitle'
              : isSouthAmerica
                ? 'editor.defaults.southAmericaSubtitle'
                : isNorthAmerica
                  ? 'editor.defaults.northAmericaSubtitle'
                  : isCaribbean
                    ? 'editor.defaults.caribbeanSubtitle'
                    : isAfrica
                      ? 'editor.defaults.africaSubtitle'
                      : isAsia
                        ? 'editor.defaults.asiaSubtitle'
                        : isMiddleEast
                          ? 'editor.defaults.middleEastSubtitle'
                          : isOceania
                            ? 'editor.defaults.oceaniaSubtitle'
                            : 'editor.defaults.subtitle',
      );
  return {
    schemaVersion: 1,
    baseMap,
    projection: isTerritoryBaseMap(baseMap)
      ? 'mercator'
      : isUsStates || isCounty || isAllCounties
        ? 'albersUsa'
        : 'naturalEarth1',
    title,
    subtitle,
    caveat: null,
    display: {
      backgroundColor: '#07130D',
      unassignedColor: '#CBD5E1',
      borderColor: '#FFFFFF',
      borderWidth: 0.55,
      showTitle: true,
      showSubtitle: true,
      showLegend: true,
      showCaveat: true,
      showMicrostates:
        !isUsStates &&
        !isCounty &&
        !isAllCounties &&
        !isSouthAmerica &&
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
        !isSouthAfrica,
      showCountryNames:
        isUsStates ||
        isCounty ||
        isAllCounties ||
        isUsCanada ||
        isCanada ||
        isBrazil ||
        isArgentina ||
        isChina ||
        isAustralia ||
        isUk ||
        isMexico ||
        isIndia ||
        isRussia ||
        isItaly ||
        isJapan ||
        isSouthAfrica ||
        isMiddleEast,
      showUsStates: false,
      showCanadaProvinces: false,
      showUkNations: false,
      showAustraliaStates: false,
      showUsTerritories: false,
      legendPosition:
        isUsStates ||
        isCounty ||
        isAllCounties ||
        isUsCanada ||
        isCanada ||
        isBrazil ||
        isArgentina ||
        isChina ||
        isAustralia ||
        isUk ||
        isMexico ||
        isIndia ||
        isRussia ||
        isItaly ||
        isJapan ||
        isSouthAfrica ||
        isMiddleEast
          ? 'bottom-right'
          : 'bottom-left',
    },
    legend: [
      { id: 'cat_1', label: t('editor.defaults.categoryA'), color: '#00853E', description: null },
      { id: 'cat_2', label: t('editor.defaults.categoryB'), color: '#DC2626', description: null },
      { id: 'cat_3', label: t('editor.defaults.categoryC'), color: '#D97706', description: null },
    ],
    regions: {},
  };
}

/**
 * Empty canvas used while an AI run is in flight. Keeps the user's projection and display
 * preferences, but clears labels, legend, and regions so the previous map cannot bleed into
 * the new one.
 */
export function createBlankMapDocument(
  base?: CanonicalMapDocument,
  flags?: Partial<SubdivisionFlags>,
): CanonicalMapDocument {
  const baseMap: BaseMapId = base?.baseMap ?? 'world';
  const fallback = createDefaultMapDocument(baseMap);
  const display: CanonicalMapDocument['display'] = {
    ...(base?.display ?? fallback.display),
    showTitle: true,
    showSubtitle: false,
    showLegend: true,
    showCaveat: false,
  };
  if (flags) {
    for (const key of SUBDIVISION_KEYS) {
      const value = flags[key];
      if (value !== undefined) display[key] = value;
    }
  }
  return {
    schemaVersion: 1,
    baseMap,
    projection: base?.projection ?? fallback.projection,
    title: '',
    subtitle: null,
    caveat: null,
    display,
    legend: [],
    regions: {},
  };
}

export function loadSavedDocument(baseMap: BaseMapId = 'world'): CanonicalMapDocument {
  try {
    if (typeof window === 'undefined') return createDefaultMapDocument(baseMap);
    const raw = window.localStorage.getItem(STORAGE_KEY_BY_BASE_MAP[baseMap]);
    if (!raw) return createDefaultMapDocument(baseMap);
    const parsed = JSON.parse(raw) as Partial<CanonicalMapDocument>;
    if (
      parsed.schemaVersion !== 1 ||
      !Array.isArray(parsed.legend) ||
      !parsed.regions ||
      (parsed.baseMap && parsed.baseMap !== baseMap)
    ) {
      return createDefaultMapDocument(baseMap);
    }
    const base = createDefaultMapDocument(baseMap);
    const display = { ...base.display, ...(parsed.display ?? {}) };
    // Maps saved under the old blue-black default adopt the green-tinted default. Custom
    // ocean colors are preserved.
    if (
      typeof display.backgroundColor === 'string' &&
      display.backgroundColor.toUpperCase() === '#0B1220'
    ) {
      display.backgroundColor = base.display.backgroundColor;
    }
    // Drafts saved before the United States rename keep the old untouched defaults; migrate
    // only those exact values so custom titles and subtitles are never overwritten.
    const title =
      baseMap === 'us_states' && parsed.title === LEGACY_US_DEFAULT_TITLE
        ? base.title
        : (parsed.title ?? base.title);
    const subtitle =
      baseMap === 'us_states' && parsed.subtitle === LEGACY_US_DEFAULT_SUBTITLE
        ? base.subtitle
        : parsed.subtitle === undefined
          ? base.subtitle
          : parsed.subtitle;
    return {
      ...base,
      ...parsed,
      baseMap,
      title,
      subtitle,
      projection: isTerritoryBaseMap(baseMap)
        ? 'mercator'
        : baseMap === 'us_states' || isCountyBaseMap(baseMap)
          ? 'albersUsa'
          : parsed.projection === 'albersUsa' || parsed.projection === undefined
            ? base.projection
            : parsed.projection,
      display,
      legend: parsed.legend.length > 0 ? parsed.legend : base.legend,
    };
  } catch {
    return createDefaultMapDocument(baseMap);
  }
}

export function persistDocument(doc: CanonicalMapDocument): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY_BY_BASE_MAP[doc.baseMap], JSON.stringify(doc));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function pushHistory(
  past: CanonicalMapDocument[],
  current: CanonicalMapDocument,
): CanonicalMapDocument[] {
  const next = [...past, current];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}
