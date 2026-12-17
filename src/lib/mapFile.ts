import type {
  BaseMapId,
  CanonicalMapDocument,
  LegendCategory,
  MapDisplaySettings,
  ProjectionId,
  RegionAssignment,
  UsHistoryEraId,
} from './contract/mapContract';
import {
  DEFAULT_US_HISTORY_ERA,
  isUsHistoryEraId,
} from '@/geo/usHistory';
import {
  createDefaultMapDocument,
  normalizeHex,
  PRESET_PALETTE,
} from '@/features/editor/store/mapDefaults';
import {
  countyMapForBaseMap,
  isCountyBaseMap,
  isLocalBaseMapId,
  isTerritoryBaseMap,
} from '@/geo/usCounties';
import { t } from '@/i18n';
import { downloadBlob } from './downloadBlob';

/**
 * Compact `.tesselmapper.json` format. The exporter writes only what differs from the map
 * type's defaults, drops category IDs (regions reference legend indices), and omits empty
 * values. The importer expands everything back into a canonical document:
 *
 *   { tm: 1, m: 'world', p?, t?, s?, c?, d?, l?: [[label, color, description?]], r?: { CODE: [index, note?] } }
 */
export const MAP_FILE_VERSION = 1;
export const MAX_MAP_FILE_BYTES = 2_000_000;
export const MAP_FILE_EXTENSION = '.tesselmapper.json';

export class MapFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MapFileError';
  }
}

const DISPLAY_KEY_TO_FIELD = {
  bg: 'backgroundColor',
  ua: 'unassignedColor',
  bd: 'borderColor',
  bw: 'borderWidth',
  ti: 'showTitle',
  su: 'showSubtitle',
  le: 'showLegend',
  cv: 'showCaveat',
  mi: 'showMicrostates',
  nm: 'showCountryNames',
  us: 'showUsStates',
  cn: 'showCanadaProvinces',
  gb: 'showUkNations',
  au: 'showAustraliaStates',
  tr: 'showUsTerritories',
  lp: 'legendPosition',
} as const satisfies Record<string, keyof MapDisplaySettings>;

type DisplayShortKey = keyof typeof DISPLAY_KEY_TO_FIELD;

export type CompactLegendEntry =
  | [string, string]
  | [string, string, string]
  | { label?: unknown; color?: unknown; description?: unknown };

export interface CompactMapFile {
  tm: typeof MAP_FILE_VERSION;
  m: BaseMapId;
  p?: ProjectionId;
  /** US history map only: the selected era (omitted when it is the default era). */
  e?: UsHistoryEraId;
  t?: string;
  s?: string | null;
  c?: string | null;
  d?: Partial<Record<DisplayShortKey, string | number | boolean | null>>;
  l?: CompactLegendEntry[];
  r?: Record<string, [number] | [number, string]>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isBaseMap(value: unknown): value is BaseMapId {
  return (
    value === 'world' ||
    value === 'us_states' ||
    value === 'us_history' ||
    value === 'us_canada' ||
    value === 'canada' ||
    value === 'brazil' ||
    value === 'argentina' ||
    value === 'china' ||
    value === 'australia' ||
    value === 'uk' ||
    value === 'mexico' ||
    value === 'india' ||
    value === 'russia' ||
    value === 'italy' ||
    value === 'japan' ||
    value === 'spain' ||
    value === 'france' ||
    value === 'chile' ||
    value === 'bahamas' ||
    value === 'bangladesh' ||
    value === 'indonesia' ||
    value === 'egypt' ||
    value === 'colombia' ||
    value === 'germany' ||
    value === 'ukraine' ||
    value === 'kyrgyzstan' ||
    value === 'pakistan' ||
    value === 'north_korea' ||
    value === 'south_korea' ||
    value === 'turkey' ||
    value === 'norway' ||
    value === 'netherlands' ||
    value === 'sweden' ||
    value === 'new_zealand' ||
    value === 'poland' ||
    value === 'south_africa' ||
    value === 'europe' ||
    value === 'south_america' ||
    value === 'north_america' ||
    value === 'caribbean' ||
    value === 'africa' ||
    value === 'asia' ||
    value === 'middle_east' ||
    value === 'oceania' ||
    (typeof value === 'string' && isLocalBaseMapId(value))
  );
}

export function baseMapLabel(baseMap: BaseMapId): string {
  if (baseMap === 'us_states') return t('maps.usName');
  if (baseMap === 'us_history') return t('maps.usHistoryName');
  if (baseMap === 'us_counties') return t('maps.counties.allName');
  if (baseMap === 'us_canada') return t('maps.usCanadaName');
  if (baseMap === 'canada') return t('maps.canadaName');
  if (baseMap === 'brazil') return t('maps.brazilName');
  if (baseMap === 'argentina') return t('maps.argentinaName');
  if (baseMap === 'china') return t('maps.chinaName');
  if (baseMap === 'australia') return t('maps.australiaName');
  if (baseMap === 'uk') return t('maps.ukName');
  if (baseMap === 'mexico') return t('maps.mexicoName');
  if (baseMap === 'india') return t('maps.indiaName');
  if (baseMap === 'russia') return t('maps.russiaName');
  if (baseMap === 'italy') return t('maps.italyName');
  if (baseMap === 'japan') return t('maps.japanName');
  if (baseMap === 'spain') return t('maps.spainName');
  if (baseMap === 'france') return t('maps.franceName');
  if (baseMap === 'chile') return t('maps.chileName');
  if (baseMap === 'bahamas') return t('maps.bahamasName');
  if (baseMap === 'bangladesh') return t('maps.bangladeshName');
  if (baseMap === 'indonesia') return t('maps.indonesiaName');
  if (baseMap === 'egypt') return t('maps.egyptName');
  if (baseMap === 'colombia') return t('maps.colombiaName');
  if (baseMap === 'germany') return t('maps.germanyName');
  if (baseMap === 'ukraine') return t('maps.ukraineName');
  if (baseMap === 'kyrgyzstan') return t('maps.kyrgyzstanName');
  if (baseMap === 'pakistan') return t('maps.pakistanName');
  if (baseMap === 'north_korea') return t('maps.northKoreaName');
  if (baseMap === 'south_korea') return t('maps.southKoreaName');
  if (baseMap === 'turkey') return t('maps.turkeyName');
  if (baseMap === 'norway') return t('maps.norwayName');
  if (baseMap === 'sweden') return t('maps.swedenName');
  if (baseMap === 'netherlands') return t('maps.netherlandsName');
  if (baseMap === 'new_zealand') return t('maps.newZealandName');
  if (baseMap === 'poland') return t('maps.polandName');
  if (baseMap === 'south_africa') return t('maps.southAfricaName');
  if (baseMap === 'europe') return t('maps.europeName');
  if (baseMap === 'south_america') return t('maps.southAmericaName');
  if (baseMap === 'north_america') return t('maps.northAmericaName');
  if (baseMap === 'caribbean') return t('maps.caribbeanName');
  if (baseMap === 'africa') return t('maps.africaName');
  if (baseMap === 'asia') return t('maps.asiaName');
  if (baseMap === 'middle_east') return t('maps.middleEastName');
  if (baseMap === 'oceania') return t('maps.oceaniaName');
  const countyMap = countyMapForBaseMap(baseMap);
  if (countyMap) return t('maps.counties.mapLabel', { state: t(countyMap.nameKey) });
  return t('maps.worldName');
}

function invalidData(): MapFileError {
  return new MapFileError(t('maps.import.errors.invalidData'));
}

function toText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/** Tolerant hex reader: accepts RRGGBB, #RGB, #RRGGBB, with an explicit fallback. */
function toHex(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const text = value.trim();
  return normalizeHex(text.startsWith('#') ? text : `#${text}`, fallback);
}

function normalizeProjection(
  baseMap: BaseMapId,
  value: unknown,
  fallback: ProjectionId,
): ProjectionId {
  if (isTerritoryBaseMap(baseMap)) return 'mercator';
  if (baseMap === 'us_states' || baseMap === 'us_history' || isCountyBaseMap(baseMap)) {
    return 'albersUsa';
  }
  return value === 'naturalEarth1' || value === 'equalEarth' || value === 'mercator'
    ? value
    : fallback;
}

function applyDisplayField(
  display: MapDisplaySettings,
  field: keyof MapDisplaySettings,
  value: unknown,
): void {
  switch (field) {
    case 'backgroundColor':
      if (typeof value === 'string') display.backgroundColor = toHex(value, display.backgroundColor);
      break;
    case 'unassignedColor':
      if (typeof value === 'string') display.unassignedColor = toHex(value, display.unassignedColor);
      break;
    case 'borderColor':
      if (typeof value === 'string') display.borderColor = toHex(value, display.borderColor);
      break;
    case 'borderWidth':
      if (typeof value === 'number' && Number.isFinite(value)) {
        display.borderWidth = Math.min(3, Math.max(0, value));
      }
      break;
    case 'legendPosition':
      if (
        value === 'bottom-left' ||
        value === 'bottom-right' ||
        value === 'top-left' ||
        value === 'top-right'
      ) {
        display.legendPosition = value;
      }
      break;
    default:
      if (typeof value === 'boolean') display[field] = value;
  }
}

function applyDisplayPatch(
  base: MapDisplaySettings,
  values: ReadonlyArray<readonly [keyof MapDisplaySettings, unknown]>,
): MapDisplaySettings {
  const display = { ...base };
  for (const [field, value] of values) applyDisplayField(display, field, value);
  return display;
}

function compactDisplay(
  display: MapDisplaySettings,
  defaults: MapDisplaySettings,
): CompactMapFile['d'] {
  const out: NonNullable<CompactMapFile['d']> = {};
  for (const [shortKey, field] of Object.entries(DISPLAY_KEY_TO_FIELD) as Array<
    [DisplayShortKey, keyof MapDisplaySettings]
  >) {
    if (display[field] !== defaults[field]) {
      out[shortKey] = display[field];
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function isDefaultLegend(legend: readonly LegendCategory[], defaults: readonly LegendCategory[]) {
  return (
    legend.length === defaults.length &&
    legend.every(
      (category, index) =>
        category.label === defaults[index].label &&
        category.color === defaults[index].color &&
        (category.description ?? null) === (defaults[index].description ?? null),
    )
  );
}

export function serializeMapDocument(doc: CanonicalMapDocument): CompactMapFile {
  const defaults = createDefaultMapDocument(doc.baseMap);
  const file: CompactMapFile = { tm: MAP_FILE_VERSION, m: doc.baseMap };

  if (doc.projection !== defaults.projection) file.p = doc.projection;
  if (doc.baseMap === 'us_history') {
    const era = doc.usHistoryEra ?? DEFAULT_US_HISTORY_ERA;
    if (era !== DEFAULT_US_HISTORY_ERA) file.e = era;
  }
  if (doc.title !== defaults.title) file.t = doc.title;
  if (doc.subtitle !== defaults.subtitle) file.s = doc.subtitle;
  if (doc.caveat !== defaults.caveat) file.c = doc.caveat;

  const display = compactDisplay(doc.display, defaults.display);
  if (display) file.d = display;

  if (!isDefaultLegend(doc.legend, defaults.legend)) {
    file.l = doc.legend.map((category) =>
      category.description
        ? [category.label, category.color, category.description]
        : [category.label, category.color],
    );
  }

  const indexById = new Map(doc.legend.map((category, index) => [category.id, index]));
  const regions: NonNullable<CompactMapFile['r']> = {};
  for (const [code, assignment] of Object.entries(doc.regions)) {
    const index = indexById.get(assignment.categoryId);
    if (index === undefined) continue;
    const note = assignment.note?.trim();
    regions[code] = note ? [index, note] : [index];
  }
  if (Object.keys(regions).length > 0) file.r = regions;

  return file;
}

export function mapDocumentToJson(doc: CanonicalMapDocument): string {
  return JSON.stringify(serializeMapDocument(doc));
}

export function downloadMapJson(doc: CanonicalMapDocument, filename = 'tesselmapper-map'): void {
  const blob = new Blob([mapDocumentToJson(doc)], { type: 'application/json;charset=utf-8' });
  downloadBlob(blob, filename.endsWith('.json') ? filename : `${filename}${MAP_FILE_EXTENSION}`);
}

function expandCompactFile(
  raw: Record<string, unknown>,
  baseMap: BaseMapId,
): CanonicalMapDocument {
  const base = createDefaultMapDocument(baseMap);

  let title = base.title;
  if ('t' in raw) {
    if (typeof raw.t !== 'string') throw invalidData();
    title = toText(raw.t, 120);
  }

  let subtitle = base.subtitle;
  if ('s' in raw) {
    if (raw.s === null) subtitle = null;
    else if (typeof raw.s === 'string') subtitle = toText(raw.s, 200) || null;
    else throw invalidData();
  }

  let caveat = base.caveat;
  if ('c' in raw) {
    if (raw.c === null) caveat = null;
    else if (typeof raw.c === 'string') caveat = toText(raw.c, 500) || null;
    else throw invalidData();
  }

  let usHistoryEra: UsHistoryEraId | null = baseMap === 'us_history' ? (base.usHistoryEra ?? null) : null;
  if (baseMap === 'us_history' && 'e' in raw) {
    if (!isUsHistoryEraId(raw.e)) throw invalidData();
    usHistoryEra = raw.e;
  }

  let display = { ...base.display };
  if ('d' in raw) {
    if (!isRecord(raw.d)) throw invalidData();
    const patch: Array<[keyof MapDisplaySettings, unknown]> = [];
    for (const [shortKey, value] of Object.entries(raw.d)) {
      const field = DISPLAY_KEY_TO_FIELD[shortKey as DisplayShortKey];
      if (field) patch.push([field, value]);
    }
    display = applyDisplayPatch(base.display, patch);
  }

  let legend = base.legend.map((category) => ({ ...category }));
  let indexMap: number[] | null = null;
  if ('l' in raw) {
    if (!Array.isArray(raw.l)) throw invalidData();
    const mapping: number[] = [];
    legend = [];
    for (const entry of raw.l) {
      let labelValue: unknown;
      let colorValue: unknown;
      let descriptionValue: unknown;
      if (Array.isArray(entry)) {
        [labelValue, colorValue, descriptionValue] = entry;
      } else if (isRecord(entry)) {
        labelValue = entry.label;
        colorValue = entry.color;
        descriptionValue = entry.description;
      } else {
        mapping.push(-1);
        continue;
      }
      const label = toText(labelValue, 80);
      if (!label) {
        mapping.push(-1);
        continue;
      }
      mapping.push(legend.length);
      legend.push({
        id: `cat_${legend.length + 1}`,
        label,
        color: toHex(
          colorValue,
          PRESET_PALETTE[legend.length % PRESET_PALETTE.length],
        ),
        description: toText(descriptionValue, 240) || null,
      });
    }
    indexMap = mapping;
  }

  const regions: Record<string, RegionAssignment> = {};
  if ('r' in raw) {
    if (!isRecord(raw.r)) throw invalidData();
    for (const [rawCode, rawValue] of Object.entries(raw.r)) {
      const code = rawCode.trim().toUpperCase();
      if (!/^[A-Z0-9-]{2,6}$/.test(code)) continue;

      let rawIndex: unknown;
      let rawNote: unknown;
      if (Array.isArray(rawValue)) {
        rawIndex = rawValue[0];
        rawNote = rawValue[1];
      } else if (typeof rawValue === 'number') {
        rawIndex = rawValue;
      } else if (isRecord(rawValue)) {
        rawIndex = rawValue.c ?? rawValue.i ?? rawValue.category;
        rawNote = rawValue.n ?? rawValue.note;
      } else {
        continue;
      }

      const index = Number(rawIndex);
      if (!Number.isInteger(index) || index < 0) continue;
      const mapped = indexMap ? indexMap[index] : index;
      if (mapped === undefined || mapped < 0 || mapped >= legend.length) continue;

      regions[code] = {
        categoryId: legend[mapped].id,
        note: toText(rawNote, 300) || null,
      };
    }
  }

  return {
    schemaVersion: 1,
    baseMap,
    usHistoryEra,
    projection: normalizeProjection(baseMap, raw.p, base.projection),
    title,
    subtitle,
    caveat,
    display,
    legend,
    regions,
  };
}

function expandFullDocument(
  raw: Record<string, unknown>,
  baseMap: BaseMapId,
): CanonicalMapDocument {
  const base = createDefaultMapDocument(baseMap);

  const title = typeof raw.title === 'string' ? toText(raw.title, 120) : base.title;
  const subtitle =
    raw.subtitle === null
      ? null
      : typeof raw.subtitle === 'string'
        ? toText(raw.subtitle, 200) || null
        : base.subtitle;
  const caveat =
    raw.caveat === null
      ? null
      : typeof raw.caveat === 'string'
        ? toText(raw.caveat, 500) || null
        : base.caveat;

  let display = { ...base.display };
  if (isRecord(raw.display)) {
    const patch = Object.entries(raw.display)
      .filter(([key]) => key in base.display)
      .map(([key, value]) => [key as keyof MapDisplaySettings, value] as const);
    display = applyDisplayPatch(base.display, patch);
  }

  const legend: LegendCategory[] = [];
  const oldToNew = new Map<string, string>();
  if (Array.isArray(raw.legend)) {
    raw.legend.forEach((entry, index) => {
      if (!isRecord(entry)) return;
      const label = toText(entry.label, 80);
      if (!label) return;
      const newId = `cat_${legend.length + 1}`;
      legend.push({
        id: newId,
        label,
        color: toHex(entry.color, PRESET_PALETTE[legend.length % PRESET_PALETTE.length]),
        description: toText(entry.description, 240) || null,
      });
      if (typeof entry.id === 'string' && !oldToNew.has(entry.id)) {
        oldToNew.set(entry.id, newId);
      }
      oldToNew.set(String(index), newId);
    });
  }

  const regions: Record<string, RegionAssignment> = {};
  if (isRecord(raw.regions)) {
    for (const [rawCode, item] of Object.entries(raw.regions)) {
      if (!isRecord(item)) continue;
      const code = rawCode.trim().toUpperCase();
      if (!/^[A-Z0-9-]{2,6}$/.test(code)) continue;
      const oldId = typeof item.categoryId === 'string' ? item.categoryId : '';
      const newId = oldToNew.get(oldId);
      if (!newId) continue;
      regions[code] = {
        categoryId: newId,
        note: toText(item.note, 300) || null,
      };
    }
  }

  const usHistoryEra: UsHistoryEraId | null =
    baseMap === 'us_history'
      ? isUsHistoryEraId(raw.usHistoryEra)
        ? raw.usHistoryEra
        : (base.usHistoryEra ?? null)
      : null;

  return {
    schemaVersion: 1,
    baseMap,
    usHistoryEra,
    projection: normalizeProjection(baseMap, raw.projection, base.projection),
    title,
    subtitle,
    caveat,
    display,
    legend,
    regions,
  };
}

function assertMapType(actual: BaseMapId, expected?: BaseMapId): void {
  if (expected && actual !== expected) {
    throw new MapFileError(
      t('maps.import.errors.wrongType', {
        actual: baseMapLabel(actual),
        expected: baseMapLabel(expected),
      }),
    );
  }
}

/**
 * Accepts both the compact export format and a full CanonicalMapDocument v1. The importer
 * fills defaults, regenerates category IDs, remaps region assignments, sanitizes text, and
 * rejects files whose map type does not match the editor when `expectedBaseMap` is provided.
 */
export function parseMapFileJson(raw: string, expectedBaseMap?: BaseMapId): CanonicalMapDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch {
    throw new MapFileError(t('maps.import.errors.invalidJson'));
  }
  if (!isRecord(parsed)) throw invalidData();

  if (parsed.schemaVersion === 1) {
    if (!isBaseMap(parsed.baseMap)) throw invalidData();
    assertMapType(parsed.baseMap, expectedBaseMap);
    return expandFullDocument(parsed, parsed.baseMap);
  }

  if (parsed.tm !== undefined) {
    if (parsed.tm !== MAP_FILE_VERSION) {
      throw new MapFileError(t('maps.import.errors.unsupported'));
    }
    if (!isBaseMap(parsed.m)) throw invalidData();
    assertMapType(parsed.m, expectedBaseMap);
    return expandCompactFile(parsed, parsed.m);
  }

  throw invalidData();
}
