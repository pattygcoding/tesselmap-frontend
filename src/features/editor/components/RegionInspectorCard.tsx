import { X } from 'lucide-react';
import type { WorldGeometryBundle } from '@/geo/useWorldGeometry';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { t } from '@/i18n';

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
    <div className="border border-mean-500/50 bg-mean-500/10 p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-paper">{selectedName}</span>
            <span className="border border-ink-700 bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] text-mean-200">
              {selectedRegionId}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-warm-400">{t('editor.inspector.subheading')}</p>
        </div>
        <button
          type="button"
          onClick={() => setSelectedRegionId(null)}
          className="btn btn-ghost h-6 w-6 shrink-0 p-0"
          aria-label={t('editor.inspector.closeAria')}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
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
              className={`inline-flex min-h-6 items-center gap-1.5 px-2 py-1 text-[11px] font-medium transition ${
                active
                  ? 'bg-paper text-ink-950'
                  : 'border border-ink-700 bg-ink-900 text-paper-dim hover:border-ink-600'
              }`}
            >
              <span
                className="h-2.5 w-2.5"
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
            className="inline-flex min-h-6 items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/20"
          >
            {t('common.clear')}
          </button>
        )}
      </div>

      <textarea
        value={selectedAssignment?.note ?? ''}
        onChange={(e) => setRegionNote(selectedRegionId, e.target.value)}
        placeholder={t('editor.inspector.notePlaceholder')}
        aria-label={t('editor.inspector.noteAria')}
        rows={2}
        className="field mt-2 resize-none text-xs"
      />
    </div>
  );
}
