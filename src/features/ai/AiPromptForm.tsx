import { useEffect } from 'react';
import { AlertTriangle, Brain, Flag, Globe2, Loader2, Square, Wand2 } from 'lucide-react';
import { useAiGenerationStore } from './useAiGenerationStore';
import { aiGate } from './aiGating';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { useAuthDialogStore } from '@/features/auth/useAuthDialogStore';
import {
  AI_REGION_LIMIT,
  isOverAiRegionLimit,
  regionTotalForScope,
  US_STATE_COUNT,
} from '@/lib/subdivisions';
import { europeRegionCount } from '@/geo/europe';
import { SOUTH_AMERICA_REGION_COUNT } from '@/geo/southAmerica';
import { NORTH_AMERICA_REGION_COUNT } from '@/geo/northAmerica';
import { CARIBBEAN_REGION_COUNT } from '@/geo/caribbean';
import { AFRICA_REGION_COUNT } from '@/geo/africa';
import { ASIA_REGION_COUNT } from '@/geo/asia';
import { MIDDLE_EAST_REGION_COUNT } from '@/geo/middleEast';
import { OCEANIA_REGION_COUNT } from '@/geo/oceania';
import { US_CANADA_REGION_COUNT } from '@/geo/usCanada';
import { CANADA_REGION_COUNT } from '@/geo/canada';
import { BRAZIL_REGION_COUNT } from '@/geo/brazil';
import { ARGENTINA_REGION_COUNT } from '@/geo/argentina';
import { CHINA_REGION_COUNT } from '@/geo/china';
import { AUSTRALIA_REGION_COUNT } from '@/geo/australia';
import { UK_REGION_COUNT } from '@/geo/uk';
import { MEXICO_REGION_COUNT } from '@/geo/mexico';
import { INDIA_REGION_COUNT } from '@/geo/india';
import { RUSSIA_REGION_COUNT } from '@/geo/russia';
import { ITALY_REGION_COUNT } from '@/geo/italy';
import { JAPAN_REGION_COUNT } from '@/geo/japan';
import { BAHAMAS_REGION_COUNT } from '@/geo/bahamas';
import { BANGLADESH_REGION_COUNT } from '@/geo/bangladesh';
import { COLOMBIA_REGION_COUNT } from '@/geo/colombia';
import { EGYPT_REGION_COUNT } from '@/geo/egypt';
import { GERMANY_REGION_COUNT } from '@/geo/germany';
import { KYRGYZSTAN_REGION_COUNT } from '@/geo/kyrgyzstan';
import { NORWAY_REGION_COUNT } from '@/geo/norway';
import { NETHERLANDS_REGION_COUNT } from '@/geo/netherlands';
import { NEW_ZEALAND_REGION_COUNT } from '@/geo/newZealand';
import { POLAND_REGION_COUNT } from '@/geo/poland';
import { SWEDEN_REGION_COUNT } from '@/geo/sweden';
import { TURKEY_REGION_COUNT } from '@/geo/turkey';
import { NORTH_KOREA_REGION_COUNT } from '@/geo/northKorea';
import { PAKISTAN_REGION_COUNT } from '@/geo/pakistan';
import { SOUTH_KOREA_REGION_COUNT } from '@/geo/southKorea';
import { UKRAINE_REGION_COUNT } from '@/geo/ukraine';
import { INDONESIA_REGION_COUNT } from '@/geo/indonesia';
import { CHILE_REGION_COUNT } from '@/geo/chile';
import { FRANCE_REGION_COUNT } from '@/geo/france';
import { SPAIN_REGION_COUNT } from '@/geo/spain';
import { SOUTH_AFRICA_REGION_COUNT } from '@/geo/southAfrica';
import { US_TERRITORY_COUNT, usRegionCount } from '@/geo/usTerritories';
import {
  DEFAULT_US_HISTORY_ERA,
  US_HISTORY_ERAS,
  usHistoryRegionCount,
  usHistoryTerritoriesForEra,
} from '@/geo/usHistory';
import {
  countyRegionCount,
  countyRegionCopy,
  countyStateName,
  isCountyBaseMap,
} from '@/geo/usCounties';
import { t, type MessageKey } from '@/i18n';
import type { UsHistoryEraId } from '@/lib/contract/mapContract';

export function AiPromptForm() {
  const s = useAiGenerationStore();
  const session = useAuthStore((state) => state.session);
  const authUid = useAuthStore((state) => state.user?.uid ?? null);
  const openAuthDialog = useAuthDialogStore((state) => state.openAuthDialog);
  const refreshEntitlement = useAiGenerationStore((state) => state.refreshEntitlement);
  const clearEntitlement = useAiGenerationStore((state) => state.clearEntitlement);
  const entitlement = useAiGenerationStore((state) => state.entitlement);
  const entitlementStatus = useAiGenerationStore((state) => state.entitlementStatus);
  const baseMap = useMapEditorStore((state) => state.doc.baseMap);
  const isCountyLevel = isCountyBaseMap(baseMap);
  const europeUkSplit = useMapEditorStore((state) => state.doc.display.showUkNations);
  const usTerritories = useMapEditorStore((state) => state.doc.display.showUsTerritories);
  const usHistoryEra = useMapEditorStore(
    (state) => state.doc.usHistoryEra ?? DEFAULT_US_HISTORY_ERA,
  );
  const setUsHistoryEra = useMapEditorStore((state) => state.setUsHistoryEra);
  const historyTerritoryCount = usHistoryTerritoriesForEra(usHistoryEra).length;
  const updateDisplay = useMapEditorStore((state) => state.updateDisplay);

  useEffect(() => {
    if (session === 'signedIn' && authUid) {
      void refreshEntitlement();
    } else {
      clearEntitlement();
    }
  }, [session, authUid, refreshEntitlement, clearEntitlement]);

  const gate = aiGate({ signedIn: session === 'signedIn', status: entitlementStatus, entitlement });

  // On the Europe and US maps the document's display flag is the single source of truth, so
  // the Style toggles and these checkboxes stay in sync. The world map keeps its separate
  // per-run AI flags.
  const ukSplitEnabled = baseMap === 'europe' ? europeUkSplit : s.includeUkNations;
  const setUkSplitEnabled = (checked: boolean) => {
    if (baseMap === 'europe') {
      updateDisplay({ showUkNations: checked });
    } else {
      s.setIncludeUkNations(checked);
    }
  };

  const regionCount = isCountyLevel
    ? countyRegionCount(baseMap)
    : baseMap === 'us_history'
      ? usHistoryRegionCount(usHistoryEra, usTerritories)
    : baseMap === 'us_states'
      ? usRegionCount(usTerritories)
      : baseMap === 'us_canada'
        ? US_CANADA_REGION_COUNT
        : baseMap === 'canada'
          ? CANADA_REGION_COUNT
          : baseMap === 'brazil'
            ? BRAZIL_REGION_COUNT
            : baseMap === 'argentina'
              ? ARGENTINA_REGION_COUNT
              : baseMap === 'china'
                ? CHINA_REGION_COUNT
                : baseMap === 'australia'
                  ? AUSTRALIA_REGION_COUNT
                  : baseMap === 'uk'
                    ? UK_REGION_COUNT
                    : baseMap === 'mexico'
                      ? MEXICO_REGION_COUNT
                      : baseMap === 'india'
                        ? INDIA_REGION_COUNT
                        : baseMap === 'russia'
                          ? RUSSIA_REGION_COUNT
                          : baseMap === 'italy'
                            ? ITALY_REGION_COUNT
                            : baseMap === 'japan'
                              ? JAPAN_REGION_COUNT
                              : baseMap === 'spain'
                                ? SPAIN_REGION_COUNT
                                : baseMap === 'france'
                                  ? FRANCE_REGION_COUNT
                                : baseMap === 'chile'
                                  ? CHILE_REGION_COUNT
                                : baseMap === 'bahamas'
                                  ? BAHAMAS_REGION_COUNT
                                : baseMap === 'indonesia'
                                  ? INDONESIA_REGION_COUNT
                                : baseMap === 'bangladesh'
                                  ? BANGLADESH_REGION_COUNT
                                : baseMap === 'egypt'
                                  ? EGYPT_REGION_COUNT
                                : baseMap === 'colombia'
                                  ? COLOMBIA_REGION_COUNT
                                : baseMap === 'germany'
                                  ? GERMANY_REGION_COUNT
                                : baseMap === 'ukraine'
                                  ? UKRAINE_REGION_COUNT
                                : baseMap === 'pakistan'
                                  ? PAKISTAN_REGION_COUNT
                                : baseMap === 'south_korea'
                                  ? SOUTH_KOREA_REGION_COUNT
                                : baseMap === 'north_korea'
                                  ? NORTH_KOREA_REGION_COUNT
                                : baseMap === 'kyrgyzstan'
                                  ? KYRGYZSTAN_REGION_COUNT
                                : baseMap === 'turkey'
                                  ? TURKEY_REGION_COUNT
                                : baseMap === 'norway'
                                  ? NORWAY_REGION_COUNT
                                : baseMap === 'sweden'
                                  ? SWEDEN_REGION_COUNT
                                : baseMap === 'netherlands'
                                  ? NETHERLANDS_REGION_COUNT
                                : baseMap === 'new_zealand'
                                  ? NEW_ZEALAND_REGION_COUNT
                                : baseMap === 'poland'
                                  ? POLAND_REGION_COUNT
                                : baseMap === 'south_africa'
                                  ? SOUTH_AFRICA_REGION_COUNT
          : baseMap === 'europe'
          ? europeRegionCount(ukSplitEnabled)
        : baseMap === 'south_america'
          ? SOUTH_AMERICA_REGION_COUNT
          : baseMap === 'north_america'
            ? NORTH_AMERICA_REGION_COUNT
            : baseMap === 'caribbean'
              ? CARIBBEAN_REGION_COUNT
              : baseMap === 'africa'
                ? AFRICA_REGION_COUNT
                : baseMap === 'asia'
                  ? ASIA_REGION_COUNT
                  : baseMap === 'middle_east'
                    ? MIDDLE_EAST_REGION_COUNT
                  : baseMap === 'oceania'
                    ? OCEANIA_REGION_COUNT
                    : regionTotalForScope(s.scope, {
            showUsStates: s.includeUsStates,
            showCanadaProvinces: s.includeCanadaProvinces,
            showUkNations: s.includeUkNations,
            showAustraliaStates: s.includeAustraliaStates,
          });
  const overRegionLimit = isOverAiRegionLimit(regionCount);

  const breakUpOptions: ReadonlyArray<{
    id: string;
    labelKey: MessageKey;
    hintKey: MessageKey;
    checked: boolean;
    onChange: (checked: boolean) => void;
  }> = [
    {
      id: 'us-states',
      labelKey: 'ai.form.usStates',
      hintKey: 'ai.form.usStatesHint',
      checked: s.includeUsStates,
      onChange: s.setIncludeUsStates,
    },
    {
      id: 'canada-provinces',
      labelKey: 'ai.form.canadaProvinces',
      hintKey: 'ai.form.canadaProvincesHint',
      checked: s.includeCanadaProvinces,
      onChange: s.setIncludeCanadaProvinces,
    },
    {
      id: 'uk-nations',
      labelKey: 'ai.form.ukNations',
      hintKey: 'ai.form.ukNationsHint',
      checked: ukSplitEnabled,
      onChange: setUkSplitEnabled,
    },
    {
      id: 'australia-states',
      labelKey: 'ai.form.australiaStates',
      hintKey: 'ai.form.australiaStatesHint',
      checked: s.includeAustraliaStates,
      onChange: s.setIncludeAustraliaStates,
    },
  ];

  // The Europe map only offers the UK split; the other break-ups belong to the world map.
  const visibleBreakUpOptions =
    baseMap === 'world'
      ? breakUpOptions
      : breakUpOptions.filter(({ id }) => id === 'uk-nations');

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!s.isGenerating) void s.startGeneration();
  };

  return (
    <>
      {!s.backendReachable && (
        <div className="border border-red-500/30 bg-red-500/10 p-2.5 text-[11px] text-red-200">
          {t('ai.form.backendOffline', { port: 3001, command: 'tesselmapper-backend' })}
        </div>
      )}

      {s.backendReachable && s.backendStatus && !s.backendStatus.configured && (
        <div className="flex items-start gap-2 border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
          <span>{t('ai.form.apiKeyHint')}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-2.5">
        <textarea
          value={s.prompt}
          onChange={(e) => s.setPrompt(e.target.value)}
          disabled={s.isGenerating}
          rows={3}
          placeholder={t('ai.form.promptPlaceholder')}
          aria-label={t('ai.form.promptAria')}
          className="field resize-none text-xs disabled:opacity-60"
        />

        {gate.locked && gate.messageKey && (
          <div className="flex items-start gap-2 border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
            <div className="min-w-0 space-y-1.5">
              <p>{t(gate.messageKey)}</p>
              {gate.showSignIn && (
                <button
                  type="button"
                  onClick={openAuthDialog}
                  className="btn btn-outline px-2 py-1 text-[11px]"
                >
                  {t('ai.form.signInToGenerate')}
                </button>
              )}
              {entitlementStatus === 'error' && !gate.showSignIn && (
                <button
                  type="button"
                  onClick={() => void refreshEntitlement()}
                  className="btn btn-outline px-2 py-1 text-[11px]"
                >
                  {t('ai.form.retryPlanCheck')}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 border border-ink-700 bg-ink-900 p-2 text-[11px]">
          <label className="flex cursor-pointer items-center gap-1.5 py-1 text-paper-muted">
            <input
              type="checkbox"
              checked={s.enableWebSearch}
              disabled={s.isGenerating}
              onChange={(e) => s.setEnableWebSearch(e.target.checked)}
              className="h-4 w-4 accent-mean-500"
            />
            <Globe2 className="h-3 w-3 text-mean-300" aria-hidden="true" />
            <span title={t('ai.form.webResearchHint')}>{t('ai.form.webResearch')}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 py-1 text-paper-muted">
            <input
              type="checkbox"
              checked={s.enableThinking}
              disabled={s.isGenerating}
              onChange={(e) => s.setEnableThinking(e.target.checked)}
              className="h-4 w-4 accent-mean-500"
            />
            <Brain className="h-3 w-3 text-mean-300" aria-hidden="true" />
            <span title={t('ai.form.reasoningHint')}>{t('ai.form.reasoning')}</span>
          </label>

          {isCountyLevel ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t(countyRegionCopy(baseMap).scopeKey, { count: regionCount })}
            </div>
          ) : baseMap === 'us_history' ? (
            <label className="flex min-w-0 flex-1 items-center gap-2 border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              <span className="shrink-0">{t('ai.form.usHistoryEra')}</span>
              <select
                value={usHistoryEra}
                disabled={s.isGenerating}
                onChange={(e) => setUsHistoryEra(e.target.value as UsHistoryEraId)}
                aria-label={t('ai.form.usHistoryEra')}
                className="field min-w-0 flex-1 px-2 py-1 text-[11px]"
              >
                {US_HISTORY_ERAS.map((era) => (
                  <option key={era.id} value={era.id}>
                    {t(era.labelKey)}
                  </option>
                ))}
              </select>
            </label>
          ) : baseMap === 'us_states' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {usTerritories
                ? t('ai.form.scopeUsStatesTerritories', {
                    states: US_STATE_COUNT,
                    territories: US_TERRITORY_COUNT,
                  })
                : t('ai.form.scopeUsStates')}
            </div>
          ) : baseMap === 'us_canada' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeUsCanada', { count: regionCount })}
            </div>
          ) : baseMap === 'canada' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeCanada', { count: regionCount })}
            </div>
          ) : baseMap === 'brazil' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeBrazil', { count: regionCount })}
            </div>
          ) : baseMap === 'argentina' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeArgentina', { count: regionCount })}
            </div>
          ) : baseMap === 'china' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeChina', { count: regionCount })}
            </div>
          ) : baseMap === 'australia' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeAustralia', { count: regionCount })}
            </div>
          ) : baseMap === 'uk' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeUk', { count: regionCount })}
            </div>
          ) : baseMap === 'mexico' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeMexico', { count: regionCount })}
            </div>
          ) : baseMap === 'india' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeIndia', { count: regionCount })}
            </div>
          ) : baseMap === 'russia' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeRussia', { count: regionCount })}
            </div>
          ) : baseMap === 'italy' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeItaly', { count: regionCount })}
            </div>
          ) : baseMap === 'japan' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeJapan', { count: regionCount })}
            </div>
          ) : baseMap === 'spain' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeSpain', { count: regionCount })}
            </div>
          ) : baseMap === 'france' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeFrance', { count: regionCount })}
            </div>
          ) : baseMap === 'chile' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeChile', { count: regionCount })}
            </div>
          ) : baseMap === 'bahamas' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeBahamas', { count: regionCount })}
            </div>
          ) : baseMap === 'indonesia' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeIndonesia', { count: regionCount })}
            </div>
          ) : baseMap === 'bangladesh' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeBangladesh', { count: regionCount })}
            </div>
          ) : baseMap === 'egypt' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeEgypt', { count: regionCount })}
            </div>
          ) : baseMap === 'colombia' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeColombia', { count: regionCount })}
            </div>
          ) : baseMap === 'germany' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeGermany', { count: regionCount })}
            </div>
          ) : baseMap === 'ukraine' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeUkraine', { count: regionCount })}
            </div>
          ) : baseMap === 'pakistan' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopePakistan', { count: regionCount })}
            </div>
          ) : baseMap === 'south_korea' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeSouthKorea', { count: regionCount })}
            </div>
          ) : baseMap === 'north_korea' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeNorthKorea', { count: regionCount })}
            </div>
          ) : baseMap === 'kyrgyzstan' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeKyrgyzstan', { count: regionCount })}
            </div>
          ) : baseMap === 'turkey' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeTurkey', { count: regionCount })}
            </div>
          ) : baseMap === 'norway' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeNorway', { count: regionCount })}
            </div>
          ) : baseMap === 'sweden' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeSweden', { count: regionCount })}
            </div>
          ) : baseMap === 'netherlands' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeNetherlands', { count: regionCount })}
            </div>
          ) : baseMap === 'new_zealand' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeNewZealand', { count: regionCount })}
            </div>
          ) : baseMap === 'poland' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopePoland', { count: regionCount })}
            </div>
          ) : baseMap === 'south_africa' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeSouthAfrica', { count: regionCount })}
            </div>
          ) : baseMap === 'europe' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeEurope', { count: regionCount })}
            </div>
          ) : baseMap === 'south_america' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeSouthAmerica', { count: regionCount })}
            </div>
          ) : baseMap === 'north_america' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeNorthAmerica', { count: regionCount })}
            </div>
          ) : baseMap === 'caribbean' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeCaribbean', { count: regionCount })}
            </div>
          ) : baseMap === 'africa' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeAfrica', { count: regionCount })}
            </div>
          ) : baseMap === 'asia' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeAsia', { count: regionCount })}
            </div>
          ) : baseMap === 'middle_east' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeMiddleEast', { count: regionCount })}
            </div>
          ) : baseMap === 'oceania' ? (
            <div className="flex items-center border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] text-warm-400">
              {t('ai.form.scopeOceania', { count: regionCount })}
            </div>
          ) : (
            <select
              aria-label={t('ai.form.scopeAria')}
              value={s.scope}
              disabled={s.isGenerating}
              onChange={(e) => s.setScope(e.target.value as 'countries' | 'all_regions')}
              className="field px-2 py-1 text-[11px]"
            >
              <option value="countries">{t('ai.form.scopeCountries')}</option>
              <option value="all_regions">{t('ai.form.scopeAllRegions')}</option>
            </select>
          )}

          <select
            aria-label={t('ai.form.displayModeAria')}
            value={s.displayMode}
            onChange={(e) => s.setDisplayMode(e.target.value as 'realtime' | 'loading_screen')}
            className="field px-2 py-1 text-[11px]"
          >
            <option value="realtime">{t('ai.form.displayRealtime')}</option>
            <option value="loading_screen">{t('ai.form.displayLoadingScreen')}</option>
          </select>
        </div>

        {baseMap === 'us_states' && (
          <fieldset className="border border-ink-700 bg-ink-900 p-2">
            <legend className="flex items-center gap-1 px-1 text-[10px] font-bold tracking-[0.14em] text-warm-400 uppercase">
              <Flag className="h-3 w-3 text-mean-300" aria-hidden="true" />
              {t('ai.form.territoriesHeading')}
            </legend>
            <label className="flex cursor-pointer items-center gap-1.5 py-1 text-[11px] text-paper-muted">
              <input
                type="checkbox"
                checked={usTerritories}
                disabled={s.isGenerating}
                onChange={(e) => updateDisplay({ showUsTerritories: e.target.checked })}
                className="h-4 w-4 accent-mean-500"
              />
              <span title={t('ai.form.territoriesHint')}>{t('ai.form.territories')}</span>
            </label>
          </fieldset>
        )}

        {baseMap === 'us_history' && (
          <fieldset className="border border-ink-700 bg-ink-900 p-2">
            <legend className="flex items-center gap-1 px-1 text-[10px] font-bold tracking-[0.14em] text-warm-400 uppercase">
              <Flag className="h-3 w-3 text-mean-300" aria-hidden="true" />
              {t('ai.form.territoriesHeading')}
            </legend>
            <label className="flex cursor-pointer items-center gap-1.5 py-1 text-[11px] text-paper-muted">
              <input
                type="checkbox"
                checked={usTerritories}
                disabled={s.isGenerating || historyTerritoryCount === 0}
                onChange={(e) => updateDisplay({ showUsTerritories: e.target.checked })}
                className="h-4 w-4 accent-mean-500"
              />
              <span title={t('ai.form.historyTerritoriesHint')}>{t('ai.form.territories')}</span>
            </label>
          </fieldset>
        )}

        {(baseMap === 'world' || baseMap === 'europe') && (
          <fieldset className="border border-ink-700 bg-ink-900 p-2">
            <legend className="flex items-center gap-1 px-1 text-[10px] font-bold tracking-[0.14em] text-warm-400 uppercase">
              <Flag className="h-3 w-3 text-mean-300" aria-hidden="true" />
              {t('ai.form.breakUpHeading')}
            </legend>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
              {visibleBreakUpOptions.map(({ id, labelKey, hintKey, checked, onChange }) => (
                <label key={id} className="flex cursor-pointer items-center gap-1.5 py-1 text-paper-muted">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={s.isGenerating}
                    onChange={(e) => onChange(e.target.checked)}
                    className="h-4 w-4 accent-mean-500"
                  />
                  <span title={t(hintKey)}>{t(labelKey)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <p
          className={`text-[10px] ${overRegionLimit ? 'font-semibold text-amber-300' : 'text-warm-400'}`}
        >
          {t('ai.form.regionBudget', { count: regionCount, limit: AI_REGION_LIMIT })}
        </p>

        {overRegionLimit && (
          <div
            role="alert"
            className="flex items-start gap-2 border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
            <span>
              {isCountyLevel
                ? t('ai.errors.tooManyRegionsCounties', {
                    count: regionCount,
                    limit: AI_REGION_LIMIT,
                  })
                : t('ai.errors.tooManyRegions', { count: regionCount, limit: AI_REGION_LIMIT })}
            </span>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={
              s.isGenerating || s.prompt.trim().length < 3 || overRegionLimit || gate.locked
            }
            className="btn btn-primary flex-1 px-3 py-2"
          >
            {s.isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                {t('ai.form.generating', { completed: s.completed, total: s.total })}
              </>
            ) : (
              <>
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                {isCountyLevel
                  ? baseMap === 'us_counties'
                    ? t('ai.form.generateAllCounties')
                    : t('ai.form.generateCounties', { state: countyStateName(baseMap) })
                  : baseMap === 'us_history'
                    ? t('ai.form.generateUsHistory')
                  : baseMap === 'us_states'
                    ? t('ai.form.generateUsStates')
                    : baseMap === 'us_canada'
                      ? t('ai.form.generateUsCanada')
                      : baseMap === 'canada'
                        ? t('ai.form.generateCanada')
                        : baseMap === 'brazil'
                          ? t('ai.form.generateBrazil')
                          : baseMap === 'argentina'
                            ? t('ai.form.generateArgentina')
                            : baseMap === 'china'
                              ? t('ai.form.generateChina')
                              : baseMap === 'australia'
                                ? t('ai.form.generateAustralia')
                                : baseMap === 'uk'
                                  ? t('ai.form.generateUk')
                                  : baseMap === 'mexico'
                                    ? t('ai.form.generateMexico')
                                    : baseMap === 'india'
                                      ? t('ai.form.generateIndia')
                                      : baseMap === 'russia'
                                        ? t('ai.form.generateRussia')
                                        : baseMap === 'italy'
                                          ? t('ai.form.generateItaly')
                                          : baseMap === 'japan'
                                            ? t('ai.form.generateJapan')
                                            : baseMap === 'spain'
                                              ? t('ai.form.generateSpain')
                                            : baseMap === 'france'
                                              ? t('ai.form.generateFrance')
                                            : baseMap === 'chile'
                                              ? t('ai.form.generateChile')
                                            : baseMap === 'bahamas'
                                              ? t('ai.form.generateBahamas')
                                            : baseMap === 'indonesia'
                                              ? t('ai.form.generateIndonesia')
                                            : baseMap === 'bangladesh'
                                              ? t('ai.form.generateBangladesh')
                                            : baseMap === 'egypt'
                                              ? t('ai.form.generateEgypt')
                                            : baseMap === 'colombia'
                                              ? t('ai.form.generateColombia')
                                            : baseMap === 'germany'
                                              ? t('ai.form.generateGermany')
                                            : baseMap === 'ukraine'
                                              ? t('ai.form.generateUkraine')
                                            : baseMap === 'pakistan'
                                              ? t('ai.form.generatePakistan')
                                            : baseMap === 'south_korea'
                                              ? t('ai.form.generateSouthKorea')
                                            : baseMap === 'north_korea'
                                              ? t('ai.form.generateNorthKorea')
                                            : baseMap === 'kyrgyzstan'
                                              ? t('ai.form.generateKyrgyzstan')
                                            : baseMap === 'turkey'
                                              ? t('ai.form.generateTurkey')
                                            : baseMap === 'norway'
                                              ? t('ai.form.generateNorway')
                                            : baseMap === 'sweden'
                                              ? t('ai.form.generateSweden')
                                            : baseMap === 'netherlands'
                                              ? t('ai.form.generateNetherlands')
                                            : baseMap === 'new_zealand'
                                              ? t('ai.form.generateNewZealand')
                                            : baseMap === 'poland'
                                              ? t('ai.form.generatePoland')
                                            : baseMap === 'south_africa'
                                              ? t('ai.form.generateSouthAfrica')
                        : baseMap === 'europe'
                        ? t('ai.form.generateEurope')
                      : baseMap === 'south_america'
                        ? t('ai.form.generateSouthAmerica')
                        : baseMap === 'north_america'
                          ? t('ai.form.generateNorthAmerica')
                          : baseMap === 'caribbean'
                            ? t('ai.form.generateCaribbean')
                            : baseMap === 'africa'
                              ? t('ai.form.generateAfrica')
                              : baseMap === 'asia'
                                ? t('ai.form.generateAsia')
                                : baseMap === 'middle_east'
                                  ? t('ai.form.generateMiddleEast')
                                : baseMap === 'oceania'
                                  ? t('ai.form.generateOceania')
                                  : t('ai.form.generate')}
              </>
            )}
          </button>
          {s.isGenerating && (
            <button
              type="button"
              onClick={s.cancelGeneration}
              title={t('ai.form.stopHint')}
              className="btn btn-danger px-3 py-2"
            >
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
              {t('common.stop')}
            </button>
          )}
        </div>
      </form>
    </>
  );
}
