import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { useAiGenerationStore } from './useAiGenerationStore';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { AiPromptForm } from './AiPromptForm';
import { AiCountryChecklist } from './AiCountryChecklist';
import { isCountyBaseMap } from '@/geo/usCounties';
import { DEFAULT_US_HISTORY_ERA, usHistoryTerritoriesForEra } from '@/geo/usHistory';
import { t } from '@/i18n';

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
  const usHistoryEra = useMapEditorStore((s) => s.doc.usHistoryEra ?? DEFAULT_US_HISTORY_ERA);
  const hasHistoryTerritories = usHistoryTerritoriesForEra(usHistoryEra).length > 0;

  useEffect(() => {
    void refreshBackendStatus();
  }, [refreshBackendStatus]);

  const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="micro-label flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-mean-300" aria-hidden="true" />
            {t('ai.panel.heading')}
          </h2>
          <p className="text-[11px] text-warm-400">
            {t('ai.panel.poweredBy', { model: modelLabel })}
          </p>
        </div>
        <span
          className={`chip ${
            !backendReachable
              ? 'border-red-500/40 bg-red-500/10 text-red-300'
              : backendStatus?.configured
                ? 'chip-accent'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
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
        <div className="border border-ink-700 bg-ink-900 p-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-medium text-paper-dim">
              {error ? t('ai.panel.generationFailed') : statusMessage || t('common.ready')}
            </span>
            <span className="shrink-0 font-mono text-[11px] font-bold text-mean-200 tabular-nums">
              {t('ai.panel.progress', { completed, total, pct })}
            </span>
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden bg-ink-800">
            <div
              className={`h-full transition-all duration-200 ${
                error ? 'bg-red-500' : 'bg-mean-500'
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
        isUsStates={baseMap === 'us_states' || baseMap === 'us_history'}
        hasUsTerritories={
          (baseMap === 'us_states' && showUsTerritories) ||
          (baseMap === 'us_history' && showUsTerritories && hasHistoryTerritories)
        }
        isEurope={baseMap === 'europe'}
        isCounty={isCountyBaseMap(baseMap)}
        onSelectCountry={onSelectCountry}
      />
    </div>
  );
}
