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
    <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
          {t('editor.countries.bulkHeading')}
        </h3>
        {targetCategory && (
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[10px] text-slate-400">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm ring-1 ring-white/20"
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
        className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 focus:border-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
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
        className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
      >
        <Paintbrush className="h-3.5 w-3.5" />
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
