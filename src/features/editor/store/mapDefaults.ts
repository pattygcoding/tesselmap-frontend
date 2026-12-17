import type { BaseMapId, CanonicalMapDocument } from '@/lib/contract/mapContract';
import {
  SUBDIVISION_KEYS,
  type SubdivisionFlags,
} from '@/lib/subdivisions';
import {
  countyMapForBaseMap,
  countyRegionCopy,
  countyStateName,
  isTerritoryBaseMap,
} from '@/geo/usCounties';
import { t } from '@/i18n';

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
  const isSpain = baseMap === 'spain';
  const isFrance = baseMap === 'france';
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
                                  : isSpain
                                    ? 'editor.defaults.spainTitle'
                                  : isFrance
                                    ? 'editor.defaults.franceTitle'
                                  : isChile
                                    ? 'editor.defaults.chileTitle'
                                  : isBahamas
                                    ? 'editor.defaults.bahamasTitle'
                                  : isIndonesia
                                    ? 'editor.defaults.indonesiaTitle'
                                  : isBangladesh
                                    ? 'editor.defaults.bangladeshTitle'
                                  : isEgypt
                                    ? 'editor.defaults.egyptTitle'
                                  : isColombia
                                    ? 'editor.defaults.colombiaTitle'
                                  : isGermany
                                    ? 'editor.defaults.germanyTitle'
                                  : isUkraine
                                    ? 'editor.defaults.ukraineTitle'
                                  : isPakistan
                                    ? 'editor.defaults.pakistanTitle'
                                  : isSouthKorea
                                    ? 'editor.defaults.southKoreaTitle'
                                  : isNorthKorea
                                    ? 'editor.defaults.northKoreaTitle'
                                  : isKyrgyzstan
                                    ? 'editor.defaults.kyrgyzstanTitle'
                                  : isTurkey
                                    ? 'editor.defaults.turkeyTitle'
                                  : isNorway
                                    ? 'editor.defaults.norwayTitle'
                                  : isSweden
                                    ? 'editor.defaults.swedenTitle'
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
                                : isSpain
                                  ? 'editor.defaults.spainSubtitle'
                                : isFrance
                                  ? 'editor.defaults.franceSubtitle'
                                : isChile
                                  ? 'editor.defaults.chileSubtitle'
                                : isBahamas
                                  ? 'editor.defaults.bahamasSubtitle'
                                : isIndonesia
                                  ? 'editor.defaults.indonesiaSubtitle'
                                : isBangladesh
                                  ? 'editor.defaults.bangladeshSubtitle'
                                : isEgypt
                                  ? 'editor.defaults.egyptSubtitle'
                                : isColombia
                                  ? 'editor.defaults.colombiaSubtitle'
                                : isGermany
                                  ? 'editor.defaults.germanySubtitle'
                                : isUkraine
                                  ? 'editor.defaults.ukraineSubtitle'
                                : isPakistan
                                  ? 'editor.defaults.pakistanSubtitle'
                                : isSouthKorea
                                  ? 'editor.defaults.southKoreaSubtitle'
                                : isNorthKorea
                                  ? 'editor.defaults.northKoreaSubtitle'
                                : isKyrgyzstan
                                  ? 'editor.defaults.kyrgyzstanSubtitle'
                                : isTurkey
                                  ? 'editor.defaults.turkeySubtitle'
                                : isNorway
                                  ? 'editor.defaults.norwaySubtitle'
                                : isSweden
                                  ? 'editor.defaults.swedenSubtitle'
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
        !isSpain &&
        !isFrance &&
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
        isSpain ||
        isFrance ||
        isChile ||
        isBahamas ||
        isIndonesia ||
        isBangladesh ||
        isEgypt ||
        isColombia ||
        isGermany ||
        isUkraine ||
        isPakistan ||
        isSouthKorea ||
        isNorthKorea ||
        isKyrgyzstan ||
        isTurkey ||
        isNorway ||
        isSweden ||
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
        isSpain ||
        isFrance ||
        isChile ||
        isBahamas ||
        isIndonesia ||
        isBangladesh ||
        isEgypt ||
        isColombia ||
        isGermany ||
        isUkraine ||
        isPakistan ||
        isSouthKorea ||
        isNorthKorea ||
        isKyrgyzstan ||
        isTurkey ||
        isNorway ||
        isSweden ||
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

/**
 * Removes draft documents saved by earlier builds. Maps are no longer persisted locally: leaving
 * a map and coming back starts from a fresh default document.
 */
export function clearLegacyDraftStorage(): void {
  try {
    if (typeof window === 'undefined') return;
    const keys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key && key.startsWith('tesselmapper:') && key.endsWith('-draft:v1')) keys.push(key);
    }
    for (const key of keys) window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors (private mode, disabled storage).
  }
}

export function pushHistory(
  past: CanonicalMapDocument[],
  current: CanonicalMapDocument,
): CanonicalMapDocument[] {
  const next = [...past, current];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}
