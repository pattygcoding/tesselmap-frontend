import type { BaseMapId, CanonicalMapDocument } from '../../../lib/contract/mapContract';
import {
  SUBDIVISION_KEYS,
  type SubdivisionFlags,
} from '../../../lib/subdivisions';
import { t } from '../../../i18n';

export const PRESET_PALETTE = [
  '#2563EB',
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
  europe: 'tesselmap:europe-draft:v1',
};

export function normalizeHex(hex: string, fallback = '#2563EB'): string {
  const clean = hex.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(clean)) return clean;
  if (/^#[0-9A-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return fallback;
}

export function createDefaultMapDocument(baseMap: BaseMapId = 'world'): CanonicalMapDocument {
  const isUsStates = baseMap === 'us_states';
  const isEurope = baseMap === 'europe';
  return {
    schemaVersion: 1,
    baseMap,
    projection: isUsStates ? 'albersUsa' : 'naturalEarth1',
    title: t(
      isUsStates
        ? 'editor.defaults.usTitle'
        : isEurope
          ? 'editor.defaults.europeTitle'
          : 'editor.defaults.title',
    ),
    subtitle: t(
      isUsStates
        ? 'editor.defaults.usSubtitle'
        : isEurope
          ? 'editor.defaults.europeSubtitle'
          : 'editor.defaults.subtitle',
    ),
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
      showMicrostates: !isUsStates,
      showCountryNames: isUsStates,
      showUsStates: false,
      showCanadaProvinces: false,
      showUkNations: false,
      showAustraliaStates: false,
      showUsTerritories: false,
      legendPosition: isUsStates ? 'bottom-right' : 'bottom-left',
    },
    legend: [
      { id: 'cat_1', label: t('editor.defaults.categoryA'), color: '#2563EB', description: null },
      { id: 'cat_2', label: t('editor.defaults.categoryB'), color: '#DC2626', description: null },
      { id: 'cat_3', label: t('editor.defaults.categoryC'), color: '#16A34A', description: null },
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
      projection:
        baseMap === 'us_states'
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
