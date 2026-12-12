import { useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import type { LegendCategory } from '../../../lib/contract/mapContract';
import { PRESET_PALETTE } from '../store/mapDefaults';
import { useRecentColorsStore } from '../color/recentColors';
import { ColorGradientPicker } from './ColorGradientPicker';
import { t } from '../../../i18n';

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
  const [pickerOpen, setPickerOpen] = useState(false);
  const rememberColor = useRecentColorsStore((s) => s.remember);
  const togglePicker = () => setPickerOpen((prev) => !prev);

  return (
    <li
      onClick={onSelect}
      className={`cursor-pointer rounded-xl border p-2.5 transition ${
        isActive
          ? 'border-emerald-400/70 bg-emerald-500/10 ring-1 ring-emerald-400/40'
          : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
      }`}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={t('editor.colorPicker.openAria', { label: cat.label })}
          aria-expanded={pickerOpen}
          title={t('editor.colorPicker.open')}
          className="h-7 w-7 shrink-0 rounded-lg ring-1 ring-white/25 transition hover:ring-white/60 focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none"
          style={{ backgroundColor: cat.color }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
            togglePicker();
          }}
        />

        <input
          type="text"
          aria-label={t('editor.legend.labelAria', { index: index + 1 })}
          value={cat.label}
          onClick={(e) => e.stopPropagation()}
          onFocus={onSelect}
          onChange={(e) => onUpdate({ label: e.target.value })}
          placeholder={t('editor.legend.labelPlaceholder')}
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs font-medium text-slate-100 focus:border-slate-600 focus:bg-slate-950 focus:outline-none"
        />

        <span
          className="shrink-0 rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300"
          title={t('editor.legend.countHint', { count })}
        >
          {count}
        </span>
      </div>

      <div
        className="mt-2 flex items-center justify-between gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center gap-1">
          {PRESET_PALETTE.slice(0, 8).map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => {
                rememberColor(swatch);
                onUpdate({ color: swatch });
              }}
              aria-label={t('editor.legend.swatchAria', { color: swatch })}
              className={`h-3.5 w-3.5 rounded-full transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                cat.color.toUpperCase() === swatch
                  ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-900'
                  : 'ring-1 ring-white/15'
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
          <button
            type="button"
            onClick={togglePicker}
            aria-label={t('editor.colorPicker.open')}
            aria-expanded={pickerOpen}
            title={t('editor.colorPicker.open')}
            className={`h-3.5 w-3.5 rounded-full ring-1 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
              pickerOpen ? 'ring-2 ring-emerald-300' : 'ring-white/25'
            }`}
            style={{
              background:
                'conic-gradient(from 90deg, #FF0000, #FFFF00, #00FF00, #00FFFF, #0000FF, #FF00FF, #FF0000)',
            }}
          />
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            title={t('editor.legend.moveUp')}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-30"
          >
            <ArrowUp className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(1)}
            title={t('editor.legend.moveDown')}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-30"
          >
            <ArrowDown className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title={t('editor.legend.delete')}
            className="rounded p-1 text-slate-400 hover:bg-red-500/20 hover:text-red-300"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {pickerOpen && (
        <ColorGradientPicker
          value={cat.color}
          onClose={() => setPickerOpen(false)}
          onChange={(color) => onUpdate({ color })}
        />
      )}
    </li>
  );
}
