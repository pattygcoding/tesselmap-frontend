import { useEffect, useState } from 'react';
import { CheckCircle2, Layers, Loader2, Square, X } from 'lucide-react';
import { useAiGenerationStore } from './useAiGenerationStore';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { AiFullLoadingScreen } from './AiFullLoadingScreen';
import { isCountyBaseMap } from '@/geo/usCounties';
import { t, type MessageKey } from '@/i18n';

export function AiLoadingOverlay() {
  const s = useAiGenerationStore();
  const baseMap = useMapEditorStore((state) => state.doc.baseMap);
  const isUsStates = baseMap === 'us_states';
  const isUsHistory = baseMap === 'us_history';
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
  const isSpain = baseMap === 'spain';
  const isFrance = baseMap === 'france';
  const isChile = baseMap === 'chile';
  const isBahamas = baseMap === 'bahamas';
  const isIndonesia = baseMap === 'indonesia';
  const isBangladesh = baseMap === 'bangladesh';
  const isEgypt = baseMap === 'egypt';
  const isColombia = baseMap === 'colombia';
  const isGermany = baseMap === 'germany';
  const isUkraine = baseMap === 'ukraine';
  const isPakistan = baseMap === 'pakistan';
  const isSouthKorea = baseMap === 'south_korea';
  const isNorthKorea = baseMap === 'north_korea';
  const isKyrgyzstan = baseMap === 'kyrgyzstan';
  const isTurkey = baseMap === 'turkey';
  const isNorway = baseMap === 'norway';
  const isSweden = baseMap === 'sweden';
  const isNetherlands = baseMap === 'netherlands';
  const isNewZealand = baseMap === 'new_zealand';
  const isPoland = baseMap === 'poland';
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
      : isUsHistory
        ? showUsTerritories
          ? 'ai.loading.mapReadyUsTerritories'
          : 'ai.loading.mapReadyUsHistory'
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
                              : isSpain
                                ? 'ai.loading.mapReadySpain'
                              : isFrance
                                ? 'ai.loading.mapReadyFrance'
                              : isChile
                                ? 'ai.loading.mapReadyChile'
                              : isBahamas
                                ? 'ai.loading.mapReadyBahamas'
                              : isIndonesia
                                ? 'ai.loading.mapReadyIndonesia'
                              : isBangladesh
                                ? 'ai.loading.mapReadyBangladesh'
                              : isEgypt
                                ? 'ai.loading.mapReadyEgypt'
                              : isColombia
                                ? 'ai.loading.mapReadyColombia'
                              : isGermany
                                ? 'ai.loading.mapReadyGermany'
                              : isUkraine
                                ? 'ai.loading.mapReadyUkraine'
                              : isPakistan
                                ? 'ai.loading.mapReadyPakistan'
                              : isSouthKorea
                                ? 'ai.loading.mapReadySouthKorea'
                              : isNorthKorea
                                ? 'ai.loading.mapReadyNorthKorea'
                              : isKyrgyzstan
                                ? 'ai.loading.mapReadyKyrgyzstan'
                              : isTurkey
                                ? 'ai.loading.mapReadyTurkey'
                              : isNorway
                                ? 'ai.loading.mapReadyNorway'
                              : isSweden
                                ? 'ai.loading.mapReadySweden'
                              : isNetherlands
                                ? 'ai.loading.mapReadyNetherlands'
                              : isNewZealand
                                ? 'ai.loading.mapReadyNewZealand'
                              : isPoland
                                ? 'ai.loading.mapReadyPoland'
                              : isSouthAfrica
                                ? 'ai.loading.mapReadySouthAfrica'
          : 'ai.loading.mapReady';
    const detailsKey: MessageKey = isCounty
      ? 'ai.loading.readyDetailsCounties'
      : isUsHistory
        ? showUsTerritories
          ? 'ai.loading.readyDetailsUsTerritories'
          : 'ai.loading.readyDetailsUsHistory'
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
                              : isSpain
                                ? 'ai.loading.readyDetailsSpain'
                              : isFrance
                                ? 'ai.loading.readyDetailsFrance'
                              : isChile
                                ? 'ai.loading.readyDetailsChile'
                              : isBahamas
                                ? 'ai.loading.readyDetailsBahamas'
                              : isIndonesia
                                ? 'ai.loading.readyDetailsIndonesia'
                              : isBangladesh
                                ? 'ai.loading.readyDetailsBangladesh'
                              : isEgypt
                                ? 'ai.loading.readyDetailsEgypt'
                              : isColombia
                                ? 'ai.loading.readyDetailsColombia'
                              : isGermany
                                ? 'ai.loading.readyDetailsGermany'
                              : isUkraine
                                ? 'ai.loading.readyDetailsUkraine'
                              : isPakistan
                                ? 'ai.loading.readyDetailsPakistan'
                              : isSouthKorea
                                ? 'ai.loading.readyDetailsSouthKorea'
                              : isNorthKorea
                                ? 'ai.loading.readyDetailsNorthKorea'
                              : isKyrgyzstan
                                ? 'ai.loading.readyDetailsKyrgyzstan'
                              : isTurkey
                                ? 'ai.loading.readyDetailsTurkey'
                              : isNorway
                                ? 'ai.loading.readyDetailsNorway'
                              : isSweden
                                ? 'ai.loading.readyDetailsSweden'
                              : isNetherlands
                                ? 'ai.loading.readyDetailsNetherlands'
                              : isNewZealand
                                ? 'ai.loading.readyDetailsNewZealand'
                              : isPoland
                                ? 'ai.loading.readyDetailsPoland'
                              : isSouthAfrica
                                ? 'ai.loading.readyDetailsSouthAfrica'
          : 'ai.loading.readyDetails';
    return (
      <div
        role="status"
        className="absolute top-16 end-4 z-30 flex max-w-[calc(100%-2rem)] items-center gap-2.5 border border-mean-500/40 bg-ink-950/95 px-3.5 py-2.5 text-xs text-paper-dim shadow-2xl backdrop-blur-md"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-mean-300" aria-hidden="true" />
        <div>
          <p className="font-semibold text-paper">
            {t(readyKey, { completed: s.completed, total: s.total })}
          </p>
          <p className="text-[11px] text-warm-400">
            {t(detailsKey, { model: s.modelLabel, seconds: secs })}
          </p>
        </div>
        <button
          type="button"
          onClick={s.dismissOverlay}
          aria-label={t('ai.loading.dismiss')}
          className="btn btn-ghost h-6 w-6 p-0"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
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
      className="absolute end-4 top-2 z-30 w-80 max-w-[calc(100%-1rem)] border border-mean-500/40 bg-ink-950/95 p-3.5 shadow-2xl backdrop-blur-md sm:top-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-mean-300" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold text-paper">{t('ai.loading.populatingLive')}</p>
            <p className="font-mono text-[10px] text-mean-200">{s.modelLabel}</p>
          </div>
        </div>
        <div className="text-right font-mono">
          <div className="text-sm font-extrabold text-paper tabular-nums">
            {s.completed}/{s.total}
          </div>
          <div className="text-[10px] text-warm-400">
            {t('common.percentWithSeconds', { pct, seconds: elapsedSec })}
          </div>
        </div>
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden bg-ink-800">
        <div
          className="h-full bg-mean-500 transition-all duration-150"
          style={{ width: `${Math.max(pct, s.completed === 0 ? 5 : pct)}%` }}
        />
      </div>

      <p className="mt-2 truncate text-[11px] text-warm-400">{s.statusMessage}</p>

      {s.lastCountry && (
        <div className="mt-2 border border-ink-700 bg-ink-900 px-2.5 py-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-paper">
              {s.lastCountry.name} ({s.lastCountry.iso3})
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 border border-ink-700 bg-ink-950 px-2 py-0.5 text-[10px] font-medium text-paper-dim">
              <span
                className="h-2 w-2"
                style={{ backgroundColor: s.lastCountry.color }}
              />
              {s.lastCountry.categoryLabel}
            </span>
          </div>
          {s.lastCountry.note && (
            <p className="mt-0.5 line-clamp-2 text-[10px] text-warm-400">{s.lastCountry.note}</p>
          )}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => s.setDisplayMode('loading_screen')}
          className="btn btn-outline min-h-6 px-2 py-1 text-[10px]"
        >
          <Layers className="h-3 w-3" aria-hidden="true" />
          {t('ai.loading.loadingScreen')}
        </button>
        <button
          type="button"
          onClick={s.cancelGeneration}
          className="btn btn-danger min-h-6 px-2 py-1 text-[10px]"
        >
          <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
          {t('common.stop')}
        </button>
      </div>
    </div>
  );
}
