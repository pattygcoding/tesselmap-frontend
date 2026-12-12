import type { LegendPosition, ProjectionId } from '../../../lib/contract/mapContract';
import { useMapEditorStore } from '../store/useMapEditorStore';

const PROJECTIONS: { id: ProjectionId; label: string }[] = [
  { id: 'naturalEarth1', label: 'Natural Earth (Default)' },
  { id: 'equalEarth', label: 'Equal Earth (Area-Accurate)' },
  { id: 'mercator', label: 'Mercator' },
];

const LEGEND_POSITIONS: { id: LegendPosition; label: string }[] = [
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-right', label: 'Bottom Right' },
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-right', label: 'Top Right' },
];

const TOGGLES = [
  ['showMicrostates', 'Show microstate pins (43)'],
  ['showLegend', 'Show legend on map'],
  ['showTitle', 'Show title'],
  ['showSubtitle', 'Show subtitle'],
  ['showCaveat', 'Show footnote / caveat'],
] as const;

const COLORS = [
  ['backgroundColor', 'Ocean'],
  ['unassignedColor', 'Unassigned'],
  ['borderColor', 'Borders'],
] as const;

const INPUT_CLS =
  'w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none';

export function StylePanel() {
  const doc = useMapEditorStore((s) => s.doc);
  const setTitle = useMapEditorStore((s) => s.setTitle);
  const setSubtitle = useMapEditorStore((s) => s.setSubtitle);
  const setCaveat = useMapEditorStore((s) => s.setCaveat);
  const setProjection = useMapEditorStore((s) => s.setProjection);
  const updateDisplay = useMapEditorStore((s) => s.updateDisplay);
  const setLegendPosition = useMapEditorStore((s) => s.setLegendPosition);

  return (
    <div className="space-y-4 text-xs">
      <section className="space-y-2">
        <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Map Labels
        </h2>
        <label className="block space-y-1">
          <span className="text-slate-300">Title</span>
          <input type="text" value={doc.title} onChange={(e) => setTitle(e.target.value)} className={INPUT_CLS} />
        </label>
        <label className="block space-y-1">
          <span className="text-slate-300">Subtitle</span>
          <input
            type="text"
            value={doc.subtitle ?? ''}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Optional subtitle"
            className={INPUT_CLS}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-slate-300">Footnote / Caveat</span>
          <textarea
            value={doc.caveat ?? ''}
            onChange={(e) => setCaveat(e.target.value)}
            rows={2}
            placeholder="Optional source or border caveat..."
            className={`${INPUT_CLS} resize-none`}
          />
        </label>
      </section>

      <section className="space-y-2">
        <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Projection &amp; Layout
        </h2>
        <label className="block space-y-1">
          <span className="text-slate-300">Projection</span>
          <select
            value={doc.projection}
            onChange={(e) => setProjection(e.target.value as ProjectionId)}
            className={INPUT_CLS}
          >
            {PROJECTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-slate-300">Legend Position</span>
          <select
            value={doc.display.legendPosition}
            onChange={(e) => setLegendPosition(e.target.value as LegendPosition)}
            className={INPUT_CLS}
          >
            {LEGEND_POSITIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Visibility &amp; Microstates
        </h2>
        {TOGGLES.map(([key, label]) => (
          <label key={key} className="flex cursor-pointer items-center justify-between gap-2 py-0.5">
            <span className="text-slate-300">{label}</span>
            <input
              type="checkbox"
              checked={doc.display[key]}
              onChange={(e) => updateDisplay({ [key]: e.target.checked })}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-sky-500"
            />
          </label>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Canvas Colors
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {COLORS.map(([key, label]) => (
            <label
              key={key}
              className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-2"
            >
              <input
                type="color"
                value={doc.display[key]}
                onChange={(e) => updateDisplay({ [key]: e.target.value.toUpperCase() })}
                className="h-6 w-full cursor-pointer rounded border-0 bg-transparent"
              />
              <span className="text-[10px] text-slate-400">{label}</span>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
