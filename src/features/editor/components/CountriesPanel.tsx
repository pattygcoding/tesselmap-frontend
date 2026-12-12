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
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('editor.countries.searchPlaceholder')}
            className="w-full rounded-lg border border-slate-800 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
          />
        </div>

        {baseMap === 'world' && (
          <WorldBulkColorPanel
            catalog={geometry.catalog}
            scope={bulkScope}
            onScopeChange={setBulkScope}
          />
        )}

        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950 p-1 text-[11px]">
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
              className={`rounded-md py-1 font-medium transition ${
                filterMode === id
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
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
              className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-xs transition ${
                isSelected
                  ? 'border-emerald-400/60 bg-emerald-500/10'
                  : 'border-transparent bg-slate-900/50 hover:border-slate-800 hover:bg-slate-900'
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
                  className="h-3.5 w-3.5 shrink-0 rounded-sm ring-1 ring-white/20"
                  style={{ backgroundColor: cat?.color ?? '#475569' }}
                />
                <span className="truncate font-medium text-slate-100">{item.name}</span>
                {item.isMicrostate && (
                  <Sparkles className="h-3 w-3 shrink-0 text-amber-400" aria-label={t('editor.countries.microstateAria')} />
                )}
                <span className="ml-auto font-mono text-[10px] text-slate-500">{item.iso3}</span>
              </button>

              {item.isMicrostate && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRegionId(item.iso3);
                    onFocusRegion(item.iso3);
                  }}
                  title={t('editor.countries.zoomHint')}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-emerald-300"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          );
        })}
        {filtered.length === 0 && (
          <li className="py-6 text-center text-xs text-slate-500">{t('editor.countries.empty')}</li>
        )}
      </ul>
    </div>
  );
}
