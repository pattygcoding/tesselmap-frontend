import type { CanonicalMapDocument, LegendCategory } from '../../../lib/contract/mapContract';
import { PRESET_PALETTE, normalizeHex } from './mapDefaults';
import { t } from '../../../i18n';

export function applyCategoryUpdate(
  legend: LegendCategory[],
  id: string,
  patch: Partial<Pick<LegendCategory, 'label' | 'color' | 'description'>>,
): LegendCategory[] {
  return legend.map((cat) =>
    cat.id === id
      ? {
          ...cat,
          ...(patch.label !== undefined ? { label: patch.label.slice(0, 80) } : {}),
          ...(patch.color !== undefined ? { color: normalizeHex(patch.color, cat.color) } : {}),
          ...(patch.description !== undefined
            ? { description: patch.description ? patch.description.slice(0, 240) : null }
            : {}),
        }
      : cat,
  );
}

export function createCategoryItem(
  legend: LegendCategory[],
  label?: string,
  color?: string,
): LegendCategory {
  const id = `cat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  const used = new Set(legend.map((c) => c.color.toUpperCase()));
  const nextColor =
    color ??
    PRESET_PALETTE.find((c) => !used.has(c)) ??
    PRESET_PALETTE[legend.length % PRESET_PALETTE.length];
  return {
    id,
    label: label?.trim() || t('editor.defaults.newCategory', { index: legend.length + 1 }),
    color: normalizeHex(nextColor),
    description: null,
  };
}

export function removeCategoryAndRegions(
  doc: CanonicalMapDocument,
  id: string,
): CanonicalMapDocument {
  const nextLegend = doc.legend.filter((cat) => cat.id !== id);
  const nextRegions: CanonicalMapDocument['regions'] = {};
  for (const [iso3, a] of Object.entries(doc.regions)) {
    if (a.categoryId !== id) nextRegions[iso3] = a;
  }
  return { ...doc, legend: nextLegend, regions: nextRegions };
}

export function reorderLegend(
  legend: LegendCategory[],
  id: string,
  direction: -1 | 1,
): LegendCategory[] | null {
  const idx = legend.findIndex((c) => c.id === id);
  const target = idx + direction;
  if (idx < 0 || target < 0 || target >= legend.length) return null;
  const next = [...legend];
  const [item] = next.splice(idx, 1);
  next.splice(target, 0, item);
  return next;
}
