import { useEffect, useState } from 'react';
import { CheckCircle2, Layers, Loader2, Square, X } from 'lucide-react';
import { useAiGenerationStore } from './useAiGenerationStore';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import { AiFullLoadingScreen } from './AiFullLoadingScreen';
import { isCountyBaseMap } from '../../geo/usCounties';
import { t, type MessageKey } from '../../i18n';

export function AiLoadingOverlay() {
  const s = useAiGenerationStore();
  const baseMap = useMapEditorStore((state) => state.doc.baseMap);
  const isUsStates = baseMap === 'us_states';
  const isCanada = baseMap === 'canada';
  const isBrazil = baseMap === 'brazil';
  const isArgentina = baseMap === 'argentina';
  const isChina = baseMap === 'china';
  const isAustralia = baseMap === 'australia';
  const isUk = baseMap === 'uk';
  const isMexico = baseMap === 'mexico';
  const isIndia = baseMap === 'india';
  const isRussia = baseMap === 'russia';
  const isItaly = baseMap === 'italy';
  const isJapan = baseMap === 'japan';
  const isSouthAfrica = baseMap === 'south_africa';
  const isCounty = isCountyBaseMap(baseMap);
  const showUsTerritories = useMapEditorStore((state) => state.doc.display.showUsTerritories);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!s.isGenerating || !s.startedAt) return;
    setElapsedSec(Math.floor((Date.now() - s.startedAt) / 1000));
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - s.startedAt!) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [s.isGenerating, s.startedAt]);

  if (s.overlayDismissed || (!s.isGenerating && s.phase !== 'done')) return null;
  const pct = s.total > 0 ? Math.min(100, Math.round((s.completed / s.total) * 100)) : 0;

  if (!s.isGenerating && s.phase === 'done') {
    const secs = s.durationMs ? (s.durationMs / 1000).toFixed(1) : elapsedSec.toString();
    // The unit follows the map: a US map is populated by states, a county map by counties,
    // and a world or Europe map by countries. The US map with territories on covers both.
    const readyKey: MessageKey = isCounty
      ? 'ai.loading.mapReadyCounties'
      : isUsStates
        ? showUsTerritories
          ? 'ai.loading.mapReadyUsTerritories'
          : 'ai.loading.mapReadyUs'
        : isCanada
          ? 'ai.loading.mapReadyCanada'
          : isBrazil
            ? 'ai.loading.mapReadyBrazil'
            : isArgentina
              ? 'ai.loading.mapReadyArgentina'
              : isChina
                ? 'ai.loading.mapReadyChina'
                : isAustralia
                  ? 'ai.loading.mapReadyAustralia'
                  : isUk
                    ? 'ai.loading.mapReadyUk'
                    : isMexico
                      ? 'ai.loading.mapReadyMexico'
                      : isIndia
                        ? 'ai.loading.mapReadyIndia'
                        : isRussia
                          ? 'ai.loading.mapReadyRussia'
                          : isItaly
                            ? 'ai.loading.mapReadyItaly'
                            : isJapan
                              ? 'ai.loading.mapReadyJapan'
                              : isSouthAfrica
                                ? 'ai.loading.mapReadySouthAfrica'
          : 'ai.loading.mapReady';
    const detailsKey: MessageKey = isCounty
      ? 'ai.loading.readyDetailsCounties'
      : isUsStates
        ? showUsTerritories
          ? 'ai.loading.readyDetailsUsTerritories'
          : 'ai.loading.readyDetailsUs'
        : isCanada
          ? 'ai.loading.readyDetailsCanada'
          : isBrazil
            ? 'ai.loading.readyDetailsBrazil'
            : isArgentina
              ? 'ai.loading.readyDetailsArgentina'
              : isChina
                ? 'ai.loading.readyDetailsChina'
                : isAustralia
                  ? 'ai.loading.readyDetailsAustralia'
                  : isUk
                    ? 'ai.loading.readyDetailsUk'
                    : isMexico
                      ? 'ai.loading.readyDetailsMexico'
                      : isIndia
                        ? 'ai.loading.readyDetailsIndia'
                        : isRussia
                          ? 'ai.loading.readyDetailsRussia'
                          : isItaly
                            ? 'ai.loading.readyDetailsItaly'
                            : isJapan
                              ? 'ai.loading.readyDetailsJapan'
                              : isSouthAfrica
                                ? 'ai.loading.readyDetailsSouthAfrica'
          : 'ai.loading.readyDetails';
    return (
      <div
        role="status"
        className="absolute top-16 right-4 z-30 flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-slate-950/92 px-3.5 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        <div>
          <p className="font-semibold text-white">
            {t(readyKey, { completed: s.completed, total: s.total })}
          </p>
          <p className="text-[11px] text-slate-400">
            {t(detailsKey, { model: s.modelLabel, seconds: secs })}
          </p>
        </div>
        <button
          type="button"
          onClick={s.dismissOverlay}
          aria-label={t('ai.loading.dismiss')}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  if (s.displayMode === 'loading_screen') {
    return (
      <AiFullLoadingScreen
        modelLabel={s.modelLabel}
        completed={s.completed}
        total={s.total}
        pct={pct}
        elapsedSec={elapsedSec}
        statusMessage={s.statusMessage}
        checklist={s.checklist}
        onSwitchToLive={() => s.setDisplayMode('realtime')}
        onCancel={s.cancelGeneration}
      />
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute right-4 bottom-20 z-30 w-80 max-w-[calc(100%-2rem)] rounded-2xl border border-emerald-500/40 bg-slate-950/92 p-3.5 shadow-2xl backdrop-blur-md sm:top-4 sm:right-4 sm:bottom-auto"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          <div>
            <p className="text-xs font-bold text-white">{t('ai.loading.populatingLive')}</p>
            <p className="font-mono text-[10px] text-emerald-300">{s.modelLabel}</p>
          </div>
        </div>
        <div className="text-right font-mono">
          <div className="text-sm font-extrabold text-white">
            {s.completed}/{s.total}
          </div>
          <div className="text-[10px] text-slate-400">
            {t('common.percentWithSeconds', { pct, seconds: elapsedSec })}
          </div>
        </div>
      </div>

      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-green-400 to-lime-300 transition-all duration-150"
          style={{ width: `${Math.max(pct, s.completed === 0 ? 5 : pct)}%` }}
        />
      </div>

      <p className="mt-2 truncate text-[11px] text-slate-300">{s.statusMessage}</p>

      {s.lastCountry && (
        <div className="mt-2 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-white">
              {s.lastCountry.name} ({s.lastCountry.iso3})
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-950 px-2 py-0.5 text-[10px] font-medium text-slate-200">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: s.lastCountry.color }}
              />
              {s.lastCountry.categoryLabel}
            </span>
          </div>
          {s.lastCountry.note && (
            <p className="mt-0.5 line-clamp-2 text-[10px] text-slate-400">{s.lastCountry.note}</p>
          )}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => s.setDisplayMode('loading_screen')}
          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-300 hover:text-white"
        >
          <Layers className="h-3 w-3" />
          {t('ai.loading.loadingScreen')}
        </button>
        <button
          type="button"
          onClick={s.cancelGeneration}
          className="inline-flex items-center gap-1 rounded-md border border-red-500/40 bg-red-500/15 px-2 py-1 text-[10px] font-semibold text-red-200 hover:bg-red-500/25"
        >
          <Square className="h-2.5 w-2.5 fill-current" />
          {t('common.stop')}
        </button>
      </div>
    </div>
  );
}
