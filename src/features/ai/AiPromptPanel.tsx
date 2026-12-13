import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { useAiGenerationStore } from './useAiGenerationStore';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import { AiPromptForm } from './AiPromptForm';
import { AiCountryChecklist } from './AiCountryChecklist';
import { isCountyBaseMap } from '../../geo/usCounties';
import { t } from '../../i18n';

interface AiPromptPanelProps {
  onSelectCountry?: (iso3: string) => void;
}

export function AiPromptPanel({ onSelectCountry }: AiPromptPanelProps) {
  const backendStatus = useAiGenerationStore((s) => s.backendStatus);
  const backendReachable = useAiGenerationStore((s) => s.backendReachable);
  const isGenerating = useAiGenerationStore((s) => s.isGenerating);
  const phase = useAiGenerationStore((s) => s.phase);
  const statusMessage = useAiGenerationStore((s) => s.statusMessage);
  const modelLabel = useAiGenerationStore((s) => s.modelLabel);
  const completed = useAiGenerationStore((s) => s.completed);
  const total = useAiGenerationStore((s) => s.total);
  const checklist = useAiGenerationStore((s) => s.checklist);
  const error = useAiGenerationStore((s) => s.error);
  const refreshBackendStatus = useAiGenerationStore((s) => s.refreshBackendStatus);
  const baseMap = useMapEditorStore((s) => s.doc.baseMap);
  const showUsTerritories = useMapEditorStore((s) => s.doc.display.showUsTerritories);

  useEffect(() => {
    void refreshBackendStatus();
  }, [refreshBackendStatus]);

  const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-200 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            {t('ai.panel.heading')}
          </h2>
          <p className="text-[11px] text-slate-400">
            {t('ai.panel.poweredBy', { model: modelLabel })}
          </p>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            !backendReachable
              ? 'bg-red-500/15 text-red-300 ring-1 ring-red-500/30'
              : backendStatus?.configured
                ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
          }`}
        >
          {!backendReachable
            ? t('ai.panel.statusOffline')
            : backendStatus?.configured
              ? t('ai.panel.statusReady')
              : t('ai.panel.statusNeeded')}
        </span>
      </div>

      <AiPromptForm />

      {(isGenerating || phase === 'done' || error) && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-medium text-slate-200">
              {error ? t('ai.panel.generationFailed') : statusMessage || t('common.ready')}
            </span>
            <span className="shrink-0 font-mono text-[11px] font-bold text-emerald-300">
              {t('ai.panel.progress', { completed, total, pct })}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                error ? 'bg-red-500' : phase === 'done' ? 'bg-emerald-400' : 'bg-lime-300'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          {error && <p className="mt-1.5 text-[11px] text-red-300">{error}</p>}
        </div>
      )}

      <AiCountryChecklist
        items={checklist}
        completed={completed}
        total={total}
        isUsStates={baseMap === 'us_states'}
        hasUsTerritories={baseMap === 'us_states' && showUsTerritories}
        isEurope={baseMap === 'europe'}
        isCounty={isCountyBaseMap(baseMap)}
        onSelectCountry={onSelectCountry}
      />
    </div>
  );
}
