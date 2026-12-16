import { useMemo } from 'react';
import { Paintbrush } from 'lucide-react';
import {
  CONTINENTS,
  type ContinentId,
} from '../../../geo/continents';
import type { WorldRegionCatalogItem } from '../../../geo/useWorldGeometry';
import { t } from '../../../i18n';
import { useMapEditorStore } from '../store/useMapEditorStore';

export type BulkScope = 'all' | ContinentId;

interface WorldBulkColorPanelProps {
  catalog: readonly WorldRegionCatalogItem[];
  scope: BulkScope;
  onScopeChange: (scope: BulkScope) => void;
}

/**
 * Two-step bulk paint: choose all regions or one continent, then color that whole selection
 * with the active legend category. Applying is one undoable store commit.
 */
export function WorldBulkColorPanel({
  catalog,
  scope,
  onScopeChange,
}: WorldBulkColorPanelProps) {
  const activeCategoryId = useMapEditorStore((s) => s.activeCategoryId);
  const legend = useMapEditorStore((s) => s.doc.legend);
  const paintRegionsWithCategory = useMapEditorStore((s) => s.paintRegionsWithCategory);

  const targetCategory =
    legend.find((category) => category.id === activeCategoryId) ?? legend[0] ?? null;

  const counts = useMemo(() => {
    const next = new Map<ContinentId, number>();
    for (const item of catalog) {
      if (!item.continent) continue;
      next.set(item.continent, (next.get(item.continent) ?? 0) + 1);
    }
    return next;
  }, [catalog]);

  const scopedRegionIds = useMemo(
    () =>
      catalog
        .filter((item) => scope === 'all' || item.continent === scope)
        .map((item) => item.iso3),
    [catalog, scope],
  );

  const activeContinent =
    scope === 'all' ? null : (CONTINENTS.find((continent) => continent.id === scope) ?? null);
  const applyLabel = activeContinent
    ? t('editor.countries.bulkApplyContinent', {
        count: scopedRegionIds.length,
        continent: t(activeContinent.labelKey),
      })
    : t('editor.countries.bulkApplyAll', { count: scopedRegionIds.length });
  const applyHint = targetCategory
    ? t('editor.countries.bulkApplyHint', {
        count: scopedRegionIds.length,
        label: targetCategory.label || t('common.untitled'),
      })
    : undefined;

  const apply = () => {
    if (!targetCategory || scopedRegionIds.length === 0) return;
    paintRegionsWithCategory(scopedRegionIds, targetCategory.id);
  };

  return (
    <section className="border border-ink-700 bg-ink-900 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="micro-label">{t('editor.countries.bulkHeading')}</h2>
        {targetCategory && (
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[10px] text-warm-400">
            <span
              className="h-2.5 w-2.5 shrink-0 ring-1 ring-ink-600"
              style={{ backgroundColor: targetCategory.color }}
            />
            <span className="truncate">{targetCategory.label || t('common.untitled')}</span>
          </span>
        )}
      </div>

      <select
        value={scope}
        onChange={(event) => {
          const value = event.target.value;
          if (value === 'all') {
            onScopeChange('all');
          } else if (CONTINENTS.some((continent) => continent.id === value)) {
            onScopeChange(value as ContinentId);
          }
        }}
        aria-label={t('editor.countries.bulkScopeAria')}
        className="field mt-2"
      >
        <option value="all">
          {t('editor.countries.bulkSelectAll')} ({catalog.length})
        </option>
        {CONTINENTS.map((continent) => (
          <option key={continent.id} value={continent.id}>
            {t(continent.labelKey)} ({counts.get(continent.id) ?? 0})
          </option>
        ))}
      </select>

      <button
        type="button"
        disabled={!targetCategory || scopedRegionIds.length === 0}
        onClick={apply}
        title={applyHint}
        className="btn btn-primary mt-2 w-full px-2.5 py-1.5 text-[11px] disabled:bg-ink-800 disabled:text-warm-500 disabled:opacity-100"
      >
        <Paintbrush className="h-3.5 w-3.5" aria-hidden="true" />
        {applyLabel}
      </button>

      {!targetCategory && (
        <p className="mt-1.5 text-[10px] text-amber-300">
          {t('editor.countries.bulkNoCategory')}
        </p>
      )}
    </section>
  );
}
