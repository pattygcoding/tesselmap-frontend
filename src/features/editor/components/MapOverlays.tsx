import type { WorldGeometryBundle } from '../../../geo/useWorldGeometry';
import { useMapEditorStore } from '../store/useMapEditorStore';
import { t } from '../../../i18n';

const LEGEND_POSITION_CLASS = {
  'bottom-left': 'bottom-4 left-4',
  'bottom-right': 'bottom-16 right-4',
  'top-left': 'top-4 left-4',
  'top-right': 'top-4 right-4',
} as const;

interface MapOverlaysProps {
  geometry: WorldGeometryBundle;
  tooltipPos: { x: number; y: number } | null;
}

export function MapOverlays({ geometry, tooltipPos }: MapOverlaysProps) {
  const title = useMapEditorStore((s) => s.doc.title);
  const subtitle = useMapEditorStore((s) => s.doc.subtitle);
  const caveat = useMapEditorStore((s) => s.doc.caveat);
  const display = useMapEditorStore((s) => s.doc.display);
  const legend = useMapEditorStore((s) => s.doc.legend);
  const hoveredRegionId = useMapEditorStore((s) => s.hoveredRegionId);
  const hoveredAssignment = useMapEditorStore((s) =>
    s.hoveredRegionId ? s.doc.regions[s.hoveredRegionId] : undefined,
  );
  const activeTool = useMapEditorStore((s) => s.activeTool);
  const activeCategoryId = useMapEditorStore((s) => s.activeCategoryId);
  const setActiveCategoryId = useMapEditorStore((s) => s.setActiveCategoryId);

  const hoveredName = hoveredRegionId
    ? (geometry.nameByIso3.get(hoveredRegionId) ?? hoveredRegionId)
    : null;
  const hoveredCategory = hoveredAssignment
    ? legend.find((c) => c.id === hoveredAssignment.categoryId)
    : null;

  return (
    <>
      {display.showTitle && title.trim() && (
        <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex flex-col items-center px-6 text-center">
          <h1 className="rounded-lg bg-slate-950/65 px-4 py-1 text-lg font-bold tracking-tight text-slate-50 shadow-sm backdrop-blur-sm sm:text-xl">
            {title}
          </h1>
          {display.showSubtitle && subtitle?.trim() && (
            <p className="mt-1 rounded-md bg-slate-950/50 px-3 py-0.5 text-xs text-slate-300 backdrop-blur-sm sm:text-sm">
              {subtitle}
            </p>
          )}
        </div>
      )}

      {display.showLegend && legend.length > 0 && (
        <aside
          className={`absolute z-10 max-h-72 w-60 overflow-y-auto rounded-xl border border-slate-700/80 bg-slate-950/88 p-3 shadow-xl backdrop-blur-md ${LEGEND_POSITION_CLASS[display.legendPosition]}`}
          aria-label={t('editor.overlays.legendAria')}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              {t('editor.overlays.legendHeading')}
            </span>
            <span className="text-[10px] text-slate-500">{t('editor.overlays.legendHint')}</span>
          </div>
          <ul className="space-y-1.5">
            {legend.map((cat) => {
              const active = activeCategoryId === cat.id && activeTool === 'paint';
              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => setActiveCategoryId(cat.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left text-xs transition ${
                      active
                        ? 'bg-emerald-500/20 text-white ring-1 ring-emerald-400/60'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-sm ring-1 ring-white/25"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate font-medium">{cat.label || t('common.untitled')}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      )}

      {display.showCaveat && caveat?.trim() && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 max-w-xl -translate-x-1/2 rounded-lg border border-slate-700/70 bg-slate-950/80 px-3 py-1 text-center text-[11px] text-slate-300 backdrop-blur-sm">
          {caveat}
        </div>
      )}

      {hoveredRegionId && hoveredName && tooltipPos && (
        <div
          className="pointer-events-none fixed z-50 max-w-xs rounded-lg border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs text-slate-100 shadow-2xl"
          style={{ left: tooltipPos.x + 14, top: tooltipPos.y + 14 }}
        >
          <div className="flex items-center gap-2">
            <span className="font-semibold">{hoveredName}</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              {hoveredRegionId}
            </span>
          </div>
          {hoveredCategory ? (
            <div className="mt-1 flex items-center gap-1.5 text-slate-300">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: hoveredCategory.color }}
              />
              <span>{hoveredCategory.label}</span>
            </div>
          ) : (
            <div className="mt-0.5 text-slate-400">{t('common.unassigned')}</div>
          )}
          {hoveredAssignment?.note && (
            <p className="mt-1 border-t border-slate-800 pt-1 text-[11px] leading-snug text-slate-300">
              {hoveredAssignment.note}
            </p>
          )}
        </div>
      )}
    </>
  );
}
