import { Eye, Loader2, Sparkles, Square } from 'lucide-react';
import type { AiCountryChecklistItem } from './aiStreamClient';
import { t } from '../../i18n';

interface AiFullLoadingScreenProps {
  modelLabel: string;
  completed: number;
  total: number;
  pct: number;
  elapsedSec: number;
  statusMessage: string;
  checklist: AiCountryChecklistItem[];
  onSwitchToLive: () => void;
  onCancel: () => void;
}

export function AiFullLoadingScreen({
  modelLabel,
  completed,
  total,
  pct,
  elapsedSec,
  statusMessage,
  checklist,
  onSwitchToLive,
  onCancel,
}: AiFullLoadingScreenProps) {
  const recentDone = checklist.filter((c) => c.status === 'done').slice(-8);

  return (
    <div
      role="dialog"
      aria-label={t('ai.loading.dialogAria')}
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/88 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/90 bg-slate-900/95 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/30">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">{t('ai.loading.fullScreenHeading')}</h2>
              <p className="font-mono text-[11px] text-emerald-300">{modelLabel}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-2xl font-extrabold tracking-tight text-white">
              {completed}
              <span className="text-slate-500">/{total}</span>
            </div>
            <div className="text-[11px] text-slate-400">
              {t('common.percentWithSeconds', { pct, seconds: elapsedSec })}
            </div>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-green-400 to-lime-300 transition-all duration-200"
            style={{ width: `${Math.max(pct, completed === 0 ? 4 : pct)}%` }}
          />
        </div>

        <p className="mt-3 flex items-center gap-2 text-xs text-slate-300">
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-400" />
          <span className="truncate">{statusMessage}</span>
        </p>

        {recentDone.length > 0 && (
          <div className="mt-4 max-h-44 space-y-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/90 p-2.5 text-[11px]">
            {recentDone.map((item) => (
              <div key={item.iso3} className="flex items-center justify-between gap-2">
                <span className="truncate font-medium text-slate-200">{item.name}:</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] text-slate-100">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.color ?? '#34D399' }}
                  />
                  {item.categoryLabel}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onSwitchToLive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
          >
            <Eye className="h-3.5 w-3.5" />
            {t('ai.loading.watchLive')}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25"
          >
            <Square className="h-3 w-3 fill-current" />
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
