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
      className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-ink-950/90 p-4 backdrop-blur-md sm:items-center"
    >
      <div className="w-full max-w-lg border border-ink-600 bg-ink-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center border border-mean-500/40 bg-mean-500/10 text-mean-300">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-paper">{t('ai.loading.fullScreenHeading')}</h2>
              <p className="font-mono text-[11px] text-mean-200">{modelLabel}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-2xl font-extrabold tracking-tight text-paper tabular-nums">
              {completed}
              <span className="text-warm-400">/{total}</span>
            </div>
            <div className="text-[11px] text-warm-400">
              {t('common.percentWithSeconds', { pct, seconds: elapsedSec })}
            </div>
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden bg-ink-800">
          <div
            className="h-full bg-mean-500 transition-all duration-200"
            style={{ width: `${Math.max(pct, completed === 0 ? 4 : pct)}%` }}
          />
        </div>

        <p className="mt-3 flex items-center gap-2 text-xs text-warm-400">
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-mean-300" aria-hidden="true" />
          <span className="truncate">{statusMessage}</span>
        </p>

        {recentDone.length > 0 && (
          <div className="mt-4 max-h-44 space-y-1 overflow-y-auto border border-ink-700 bg-ink-950 p-2.5 text-[11px]">
            {recentDone.map((item) => (
              <div key={item.iso3} className="flex items-center justify-between gap-2">
                <span className="truncate font-medium text-paper-dim">{item.name}:</span>
                <span className="inline-flex items-center gap-1.5 border border-ink-700 bg-ink-900 px-2 py-0.5 text-[10px] text-paper-dim">
                  <span
                    className="h-2 w-2"
                    style={{ backgroundColor: item.color ?? '#2FA96D' }}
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
            className="btn btn-outline border-mean-500/40 bg-mean-500/10 px-3 py-1.5 text-mean-200 hover:bg-mean-500/20 hover:text-mean-100"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {t('ai.loading.watchLive')}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="btn btn-danger px-3 py-1.5"
          >
            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
