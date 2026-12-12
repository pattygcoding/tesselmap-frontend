import { X } from 'lucide-react';
import type { WorldGeometryBundle } from '../../../geo/useWorldGeometry';
import { useMapEditorStore } from '../store/useMapEditorStore';
import { t } from '../../../i18n';

interface RegionInspectorCardProps {
  geometry: WorldGeometryBundle;
}

export function RegionInspectorCard({ geometry }: RegionInspectorCardProps) {
  const selectedRegionId = useMapEditorStore((s) => s.selectedRegionId);
  const selectedAssignment = useMapEditorStore((s) =>
    s.selectedRegionId ? s.doc.regions[s.selectedRegionId] : undefined,
  );
  const legend = useMapEditorStore((s) => s.doc.legend);
  const paintRegionWithCategory = useMapEditorStore((s) => s.paintRegionWithCategory);
  const setSelectedRegionId = useMapEditorStore((s) => s.setSelectedRegionId);
  const setRegionNote = useMapEditorStore((s) => s.setRegionNote);

  if (!selectedRegionId) return null;
  const selectedName = geometry.nameByIso3.get(selectedRegionId) ?? selectedRegionId;

  return (
    <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-white">{selectedName}</span>
            <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
              {selectedRegionId}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">{t('editor.inspector.subheading')}</p>
        </div>
        <button
          type="button"
          onClick={() => setSelectedRegionId(null)}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          aria-label={t('editor.inspector.closeAria')}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {legend.map((cat) => {
          const active = selectedAssignment?.categoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => paintRegionWithCategory(selectedRegionId, cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                active
                  ? 'bg-slate-100 text-slate-950'
                  : 'bg-slate-900/80 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: cat.color }}
              />
              {cat.label || t('common.untitled')}
            </button>
          );
        })}
        {selectedAssignment && (
          <button
            type="button"
            onClick={() => paintRegionWithCategory(selectedRegionId, null)}
            className="rounded-md bg-slate-900/80 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/20"
          >
            {t('common.clear')}
          </button>
        )}
      </div>

      <textarea
        value={selectedAssignment?.note ?? ''}
        onChange={(e) => setRegionNote(selectedRegionId, e.target.value)}
        placeholder={t('editor.inspector.notePlaceholder')}
        rows={2}
        className="mt-2 w-full resize-none rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
      />
    </div>
  );
}
