import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import type { LegendCategory } from '../../../lib/contract/mapContract';
import { PRESET_PALETTE } from '../store/mapDefaults';

interface LegendCategoryRowProps {
  cat: LegendCategory;
  index: number;
  total: number;
  count: number;
  isActive: boolean;
  onSelect: () => void;
  onUpdate: (patch: Partial<Pick<LegendCategory, 'label' | 'color'>>) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}

export function LegendCategoryRow({
  cat,
  index,
  total,
  count,
  isActive,
  onSelect,
  onUpdate,
  onMove,
  onDelete,
}: LegendCategoryRowProps) {
  return (
    <li
      onClick={onSelect}
      className={`cursor-pointer rounded-xl border p-2.5 transition ${
        isActive
          ? 'border-sky-400/70 bg-sky-500/10 ring-1 ring-sky-400/40'
          : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
      }`}
    >
      <div className="flex items-center gap-2">
        <label
          className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-white/25"
          style={{ backgroundColor: cat.color }}
          onClick={(e) => e.stopPropagation()}
          title="Pick category color"
        >
          <input
            type="color"
            aria-label={`Color for ${cat.label}`}
            value={cat.color}
            onChange={(e) => onUpdate({ color: e.target.value })}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>

        <input
          type="text"
          aria-label={`Label for category ${index + 1}`}
          value={cat.label}
          onClick={(e) => e.stopPropagation()}
          onFocus={onSelect}
          onChange={(e) => onUpdate({ label: e.target.value })}
          placeholder="Legend label"
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs font-medium text-slate-100 focus:border-slate-600 focus:bg-slate-950 focus:outline-none"
        />

        <span
          className="shrink-0 rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300"
          title={`${count} regions colored`}
        >
          {count}
        </span>
      </div>

      <div
        className="mt-2 flex items-center justify-between gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap gap-1">
          {PRESET_PALETTE.slice(0, 8).map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => onUpdate({ color: swatch })}
              aria-label={`Set color ${swatch}`}
              className={`h-3.5 w-3.5 rounded-full transition hover:scale-110 ${
                cat.color.toUpperCase() === swatch
                  ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-900'
                  : 'ring-1 ring-white/15'
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            title="Move up"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-30"
          >
            <ArrowUp className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(1)}
            title="Move down"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-30"
          >
            <ArrowDown className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Delete category"
            className="rounded p-1 text-slate-400 hover:bg-red-500/20 hover:text-red-300"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </li>
  );
}
