import { useMemo, useState } from 'react';
import { Crosshair, Search, Sparkles } from 'lucide-react';
import type { BaseMapId } from '../../../lib/contract/mapContract';
import type { WorldGeometryBundle } from '../../../geo/useWorldGeometry';
import { WorldBulkColorPanel, type BulkScope } from './WorldBulkColorPanel';
import { useMapEditorStore } from '../store/useMapEditorStore';
import { RegionInspectorCard } from './RegionInspectorCard';
import { t } from '../../../i18n';

interface CountriesPanelProps {
  geometry: WorldGeometryBundle;
  baseMap: BaseMapId;
  onFocusRegion: (iso3: string) => void;
}

export function CountriesPanel({ geometry, baseMap, onFocusRegion }: CountriesPanelProps) {
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'microstates' | 'painted'>('all');
  const [bulkScope, setBulkScope] = useState<BulkScope>('all');

  const regions = useMapEditorStore((s) => s.doc.regions);
  const legend = useMapEditorStore((s) => s.doc.legend);
  const activeCategoryId = useMapEditorStore((s) => s.activeCategoryId);
  const selectedRegionId = useMapEditorStore((s) => s.selectedRegionId);
  const paintRegionWithCategory = useMapEditorStore((s) => s.paintRegionWithCategory);
  const setSelectedRegionId = useMapEditorStore((s) => s.setSelectedRegionId);

  const colorByCat = useMemo(() => new Map(legend.map((c) => [c.id, c])), [legend]);

  const scopedCatalog = useMemo(
    () =>
      baseMap === 'world' && bulkScope !== 'all'
        ? geometry.catalog.filter((item) => item.continent === bulkScope)
        : geometry.catalog,
    [geometry.catalog, baseMap, bulkScope],
  );

  const filterCounts = useMemo(
    () => ({
      all: scopedCatalog.length,
      microstates: scopedCatalog.filter((item) => item.isMicrostate).length,
      painted: scopedCatalog.filter((item) => regions[item.iso3]).length,
    }),
    [scopedCatalog, regions],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedCatalog.filter((item) => {
      if (filterMode === 'microstates' && !item.isMicrostate) return false;
      if (filterMode === 'painted' && !regions[item.iso3]) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.iso3.toLowerCase().includes(q) ||
        (item.regionGroup?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedCatalog, query, filterMode, regions]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <RegionInspectorCard geometry={geometry} />

      <div className="space-y-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-warm-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('editor.countries.searchPlaceholder')}
            aria-label={t('editor.countries.searchAria')}
            className="field py-1.5 pr-3 pl-8 text-xs"
          />
        </div>

        {baseMap === 'world' && (
          <WorldBulkColorPanel
            catalog={geometry.catalog}
            scope={bulkScope}
            onScopeChange={setBulkScope}
          />
        )}

        <div className="grid grid-cols-3 gap-1 border border-ink-700 bg-ink-950 p-1 text-[10px]">
          {(
            [
              { id: 'all', labelKey: 'editor.countries.filterAll', count: filterCounts.all },
              { id: 'microstates', labelKey: 'editor.countries.filterMicrostates', count: filterCounts.microstates },
              { id: 'painted', labelKey: 'editor.countries.filterPainted', count: filterCounts.painted },
            ] as const
          ).map(({ id, labelKey, count }) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterMode(id)}
              className={`inline-flex min-h-6 items-center justify-center px-1 py-1 font-bold tracking-[0.06em] uppercase transition ${
                filterMode === id
                  ? 'bg-mean-500/15 text-mean-200'
                  : 'text-warm-400 hover:text-paper'
              }`}
            >
              {t(labelKey, { count })}
            </button>
          ))}
        </div>
      </div>

      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
        {filtered.map((item) => {
          const assigned = regions[item.iso3];
          const cat = assigned ? colorByCat.get(assigned.categoryId) : undefined;
          const isSelected = selectedRegionId === item.iso3;

          return (
            <li
              key={item.iso3}
              className={`flex items-center gap-2 border px-2 py-1.5 text-xs transition ${
                isSelected
                  ? 'border-mean-500/60 bg-mean-500/10'
                  : 'border-transparent hover:border-ink-700 hover:bg-ink-850'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  const targetCat = activeCategoryId ?? legend[0]?.id ?? null;
                  const next = assigned?.categoryId === targetCat ? null : targetCat;
                  paintRegionWithCategory(item.iso3, next);
                }}
                title={
                  cat
                    ? t('editor.countries.paintedHint', { label: cat.label })
                    : t('editor.countries.paintHint')
                }
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 ring-1 ring-ink-600"
                  style={{ backgroundColor: cat?.color ?? '#475569' }}
                />
                <span className="truncate font-medium text-paper-dim">{item.name}</span>
                {item.isMicrostate && (
                  <>
                    <Sparkles className="h-3 w-3 shrink-0 text-amber-400" aria-hidden="true" />
                    <span className="sr-only">{t('editor.countries.microstateAria')}</span>
                  </>
                )}
                <span className="ml-auto font-mono text-[10px] text-warm-400">{item.iso3}</span>
              </button>

              {item.isMicrostate && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRegionId(item.iso3);
                    onFocusRegion(item.iso3);
                  }}
                  title={t('editor.countries.zoomHint')}
                  aria-label={t('editor.countries.zoomHint')}
                  className="btn btn-ghost h-6 w-6 shrink-0 p-0 hover:text-mean-300"
                >
                  <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </li>
          );
        })}
        {filtered.length === 0 && (
          <li className="py-6 text-center text-xs text-warm-400">{t('editor.countries.empty')}</li>
        )}
      </ul>
    </div>
  );
}
