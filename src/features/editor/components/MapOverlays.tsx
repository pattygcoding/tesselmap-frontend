import type { WorldGeometryBundle } from '@/geo/useWorldGeometry';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { t } from '@/i18n';

const LEGEND_POSITION_CLASS = {
  'bottom-left': 'bottom-4 start-4',
  'bottom-right': 'bottom-16 end-4',
  'top-left': 'top-4 start-4',
  'top-right': 'top-4 end-4',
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
        <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex flex-col items-center px-3 text-center sm:top-3 sm:px-6">
          <h1 className="bg-ink-950/80 px-2.5 py-0.5 text-base font-bold tracking-[-0.01em] text-paper backdrop-blur-sm sm:px-4 sm:py-1 sm:text-xl">
            {title}
          </h1>
          {display.showSubtitle && subtitle?.trim() && (
            <p className="mt-1 bg-ink-950/70 px-2 py-0.5 text-[11px] text-warm-400 backdrop-blur-sm sm:px-3 sm:text-sm">
              {subtitle}
            </p>
          )}
        </div>
      )}

      {display.showLegend && legend.length > 0 && (
        <>
          {/* Mobile: one-line strip pinned to the bottom so it never covers the title. */}
          <aside
            className="absolute inset-x-2 bottom-2 z-10 border border-ink-600 bg-ink-950/95 pe-16 shadow-xl backdrop-blur-md sm:hidden"
            aria-label={t('editor.overlays.legendAria')}
          >
            <div className="flex items-center gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="micro-label shrink-0 px-1">
                {t('editor.overlays.legendHeading')}
              </span>
              {legend.map((cat) => {
                const active = activeCategoryId === cat.id && activeTool === 'paint';
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategoryId(cat.id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-6 shrink-0 items-center gap-1.5 border px-1.5 py-1 text-[10px] transition ${
                      active
                        ? 'border-mean-500/50 bg-mean-500/15 text-paper'
                        : 'border-ink-700 text-paper-dim hover:bg-ink-850'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 ring-1 ring-white/25"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="max-w-24 truncate font-medium">
                      {cat.label || t('common.untitled')}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Tablet and desktop: full legend card. */}
          <aside
            className={`absolute z-10 hidden max-h-72 w-60 overflow-y-auto border border-ink-600 bg-ink-950/95 p-3 shadow-xl backdrop-blur-md sm:block ${LEGEND_POSITION_CLASS[display.legendPosition]}`}
            aria-label={t('editor.overlays.legendAria')}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="micro-label">
                {t('editor.overlays.legendHeading')}
              </span>
              <span className="text-[10px] text-warm-400">{t('editor.overlays.legendHint')}</span>
            </div>
            <ul className="space-y-1.5">
              {legend.map((cat) => {
                const active = activeCategoryId === cat.id && activeTool === 'paint';
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => setActiveCategoryId(cat.id)}
                      aria-pressed={active}
                      className={`flex w-full items-center gap-2.5 px-2 py-1 text-left text-xs transition ${
                        active
                          ? 'bg-mean-500/15 text-paper ring-1 ring-mean-500/50'
                          : 'text-paper-dim hover:bg-ink-850'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 ring-1 ring-white/25"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate font-medium">{cat.label || t('common.untitled')}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        </>
      )}

      {display.showCaveat && caveat?.trim() && (
        <div className="pointer-events-none absolute bottom-12 left-1/2 z-10 w-max max-w-[calc(100%-1rem)] -translate-x-1/2 border border-ink-600 bg-ink-950/85 px-3 py-1 text-center text-[11px] text-warm-400 backdrop-blur-sm sm:bottom-3">
          {caveat}
        </div>
      )}

      {hoveredRegionId && hoveredName && tooltipPos && (
        <div
          className="pointer-events-none fixed z-50 max-w-xs border border-ink-600 bg-ink-950/95 px-3 py-2 text-xs text-paper-dim shadow-2xl"
          style={{ left: tooltipPos.x + 14, top: tooltipPos.y + 14 }}
        >
          <div className="flex items-center gap-2">
            <span className="font-semibold">{hoveredName}</span>
            <span className="border border-ink-700 bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] text-warm-400">
              {hoveredRegionId}
            </span>
          </div>
          {hoveredCategory ? (
            <div className="mt-1 flex items-center gap-1.5 text-warm-400">
              <span
                className="inline-block h-2.5 w-2.5"
                style={{ backgroundColor: hoveredCategory.color }}
              />
              <span>{hoveredCategory.label}</span>
            </div>
          ) : (
            <div className="mt-0.5 text-warm-400">{t('common.unassigned')}</div>
          )}
          {hoveredAssignment?.note && (
            <p className="mt-1 border-t border-ink-700 pt-1 text-[11px] leading-snug text-warm-400">
              {hoveredAssignment.note}
            </p>
          )}
        </div>
      )}
    </>
  );
}
