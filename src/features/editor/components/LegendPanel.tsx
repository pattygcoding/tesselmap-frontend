import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useMapEditorStore } from '../store/useMapEditorStore';
import { LegendCategoryRow } from './LegendCategoryRow';
import { t } from '../../../i18n';

export function LegendPanel() {
  const legend = useMapEditorStore((s) => s.doc.legend);
  const regions = useMapEditorStore((s) => s.doc.regions);
  const activeCategoryId = useMapEditorStore((s) => s.activeCategoryId);
  const activeTool = useMapEditorStore((s) => s.activeTool);
  const setActiveCategoryId = useMapEditorStore((s) => s.setActiveCategoryId);
  const addCategory = useMapEditorStore((s) => s.addCategory);
  const updateCategory = useMapEditorStore((s) => s.updateCategory);
  const deleteCategory = useMapEditorStore((s) => s.deleteCategory);
  const moveCategory = useMapEditorStore((s) => s.moveCategory);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of Object.values(regions)) map.set(a.categoryId, (map.get(a.categoryId) ?? 0) + 1);
    return map;
  }, [regions]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold tracking-wider text-slate-300 uppercase">
            {t('editor.legend.heading')}
          </h2>
          <p className="text-[11px] text-slate-400">{t('editor.legend.subheading')}</p>
        </div>
        <button
          type="button"
          onClick={() => addCategory()}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-3.5 w-3.5" />
          {t('common.add')}
        </button>
      </div>

      {legend.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
          {t('editor.legend.emptyPrefix')}
          <strong>{t('editor.legend.emptyAction')}</strong>
          {t('editor.legend.emptySuffix')}
        </div>
      ) : (
        <ul className="space-y-2">
          {legend.map((cat, idx) => (
            <LegendCategoryRow
              key={cat.id}
              cat={cat}
              index={idx}
              total={legend.length}
              count={counts.get(cat.id) ?? 0}
              isActive={activeCategoryId === cat.id && activeTool === 'paint'}
              onSelect={() => setActiveCategoryId(cat.id)}
              onUpdate={(patch) => updateCategory(cat.id, patch)}
              onMove={(dir) => moveCategory(cat.id, dir)}
              onDelete={() => deleteCategory(cat.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
