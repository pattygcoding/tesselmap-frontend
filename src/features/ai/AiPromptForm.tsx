import { AlertTriangle, Brain, Flag, Globe2, Loader2, Square, Wand2 } from 'lucide-react';
import { useAiGenerationStore } from './useAiGenerationStore';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import {
  AI_REGION_LIMIT,
  isOverAiRegionLimit,
  regionTotalForScope,
  US_STATE_COUNT,
} from '../../lib/subdivisions';
import { europeRegionCount } from '../../geo/europe';
import { SOUTH_AMERICA_REGION_COUNT } from '../../geo/southAmerica';
import { NORTH_AMERICA_REGION_COUNT } from '../../geo/northAmerica';
import { CARIBBEAN_REGION_COUNT } from '../../geo/caribbean';
import { AFRICA_REGION_COUNT } from '../../geo/africa';
import { ASIA_REGION_COUNT } from '../../geo/asia';
import { MIDDLE_EAST_REGION_COUNT } from '../../geo/middleEast';
import { OCEANIA_REGION_COUNT } from '../../geo/oceania';
import { US_CANADA_REGION_COUNT } from '../../geo/usCanada';
import { CANADA_REGION_COUNT } from '../../geo/canada';
import { BRAZIL_REGION_COUNT } from '../../geo/brazil';
import { ARGENTINA_REGION_COUNT } from '../../geo/argentina';
import { CHINA_REGION_COUNT } from '../../geo/china';
import { AUSTRALIA_REGION_COUNT } from '../../geo/australia';
import { UK_REGION_COUNT } from '../../geo/uk';
import { MEXICO_REGION_COUNT } from '../../geo/mexico';
import { INDIA_REGION_COUNT } from '../../geo/india';
import { RUSSIA_REGION_COUNT } from '../../geo/russia';
import { ITALY_REGION_COUNT } from '../../geo/italy';
import { JAPAN_REGION_COUNT } from '../../geo/japan';
import { SOUTH_AFRICA_REGION_COUNT } from '../../geo/southAfrica';
import { US_TERRITORY_COUNT, usRegionCount } from '../../geo/usTerritories';
import {
  countyRegionCount,
  countyRegionCopy,
  countyStateName,
  isCountyBaseMap,
} from '../../geo/usCounties';
import { t, type MessageKey } from '../../i18n';

const EXAMPLE_KEYS: MessageKey[] = [
  'ai.form.examples.alcohol',
  'ai.form.examples.drivingSide',
  'ai.form.examples.writingScripts',
  'ai.form.examples.healthcare',
];

const COUNTY_EXAMPLE_KEYS: MessageKey[] = [
  'ai.form.examples.countyHealth',
  'ai.form.examples.countyTurnout',
  'ai.form.examples.countyIncome',
];
export function AiPromptForm() {
  const s = useAiGenerationStore();
  const baseMap = useMapEditorStore((state) => state.doc.baseMap);
  const isCountyLevel = isCountyBaseMap(baseMap);
  const europeUkSplit = useMapEditorStore((state) => state.doc.display.showUkNations);
  const usTerritories = useMapEditorStore((state) => state.doc.display.showUsTerritories);
  const updateDisplay = useMapEditorStore((state) => state.updateDisplay);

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
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-[11px] text-red-200">
          {t('ai.form.backendOffline', { port: 3001, command: 'tesselmap-backend' })}
        </div>
      )}

      {s.backendReachable && s.backendStatus && !s.backendStatus.configured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{t('ai.form.apiKeyHint', { path: 'tesselmap-backend/.env' })}</span>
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
          className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none disabled:opacity-60"
        />

        <div className="flex flex-wrap gap-1">
          {(isCountyLevel ? COUNTY_EXAMPLE_KEYS : EXAMPLE_KEYS).map((key) => (
            <button
              key={key}
              type="button"
              disabled={s.isGenerating}
              onClick={() => s.setPrompt(t(key))}
              className="rounded-md border border-slate-800 bg-slate-950/90 px-2 py-1 text-left text-[10px] text-slate-300 transition hover:border-emerald-500/50 hover:text-emerald-200 disabled:opacity-40"
            >
              {t(key)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-2 text-[11px]">
          <label className="flex cursor-pointer items-center gap-1.5 text-slate-300">
            <input
              type="checkbox"
              checked={s.enableWebSearch}
              disabled={s.isGenerating}
              onChange={(e) => s.setEnableWebSearch(e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-500"
            />
            <Globe2 className="h-3 w-3 text-emerald-400" />
            <span title={t('ai.form.webResearchHint')}>{t('ai.form.webResearch')}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-slate-300">
            <input
              type="checkbox"
              checked={s.enableThinking}
              disabled={s.isGenerating}
              onChange={(e) => s.setEnableThinking(e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-500"
            />
            <Brain className="h-3 w-3 text-green-400" />
            <span title={t('ai.form.reasoningHint')}>{t('ai.form.reasoning')}</span>
          </label>

          {isCountyLevel ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t(countyRegionCopy(baseMap).scopeKey, { count: regionCount })}
            </div>
          ) : baseMap === 'us_states' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {usTerritories
                ? t('ai.form.scopeUsStatesTerritories', {
                    states: US_STATE_COUNT,
                    territories: US_TERRITORY_COUNT,
                  })
                : t('ai.form.scopeUsStates')}
            </div>
          ) : baseMap === 'us_canada' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeUsCanada', { count: regionCount })}
            </div>
          ) : baseMap === 'canada' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeCanada', { count: regionCount })}
            </div>
          ) : baseMap === 'brazil' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeBrazil', { count: regionCount })}
            </div>
          ) : baseMap === 'argentina' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeArgentina', { count: regionCount })}
            </div>
          ) : baseMap === 'china' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeChina', { count: regionCount })}
            </div>
          ) : baseMap === 'australia' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeAustralia', { count: regionCount })}
            </div>
          ) : baseMap === 'uk' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeUk', { count: regionCount })}
            </div>
          ) : baseMap === 'mexico' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeMexico', { count: regionCount })}
            </div>
          ) : baseMap === 'india' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeIndia', { count: regionCount })}
            </div>
          ) : baseMap === 'russia' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeRussia', { count: regionCount })}
            </div>
          ) : baseMap === 'italy' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeItaly', { count: regionCount })}
            </div>
          ) : baseMap === 'japan' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeJapan', { count: regionCount })}
            </div>
          ) : baseMap === 'south_africa' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeSouthAfrica', { count: regionCount })}
            </div>
          ) : baseMap === 'europe' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeEurope', { count: regionCount })}
            </div>
          ) : baseMap === 'south_america' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeSouthAmerica', { count: regionCount })}
            </div>
          ) : baseMap === 'north_america' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeNorthAmerica', { count: regionCount })}
            </div>
          ) : baseMap === 'caribbean' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeCaribbean', { count: regionCount })}
            </div>
          ) : baseMap === 'africa' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeAfrica', { count: regionCount })}
            </div>
          ) : baseMap === 'asia' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeAsia', { count: regionCount })}
            </div>
          ) : baseMap === 'middle_east' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeMiddleEast', { count: regionCount })}
            </div>
          ) : baseMap === 'oceania' ? (
            <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300">
              {t('ai.form.scopeOceania', { count: regionCount })}
            </div>
          ) : (
            <select
              aria-label={t('ai.form.scopeAria')}
              value={s.scope}
              disabled={s.isGenerating}
              onChange={(e) => s.setScope(e.target.value as 'countries' | 'all_regions')}
              className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 focus:border-emerald-400 focus:outline-none"
            >
              <option value="countries">{t('ai.form.scopeCountries')}</option>
              <option value="all_regions">{t('ai.form.scopeAllRegions')}</option>
            </select>
          )}

          <select
            aria-label={t('ai.form.displayModeAria')}
            value={s.displayMode}
            onChange={(e) => s.setDisplayMode(e.target.value as 'realtime' | 'loading_screen')}
            className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 focus:border-emerald-400 focus:outline-none"
          >
            <option value="realtime">{t('ai.form.displayRealtime')}</option>
            <option value="loading_screen">{t('ai.form.displayLoadingScreen')}</option>
          </select>
        </div>

        {baseMap === 'us_states' && (
          <fieldset className="rounded-xl border border-slate-800 bg-slate-950/80 p-2">
            <legend className="flex items-center gap-1 px-1 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
              <Flag className="h-3 w-3 text-emerald-400" />
              {t('ai.form.territoriesHeading')}
            </legend>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-300">
              <input
                type="checkbox"
                checked={usTerritories}
                disabled={s.isGenerating}
                onChange={(e) => updateDisplay({ showUsTerritories: e.target.checked })}
                className="h-3.5 w-3.5 accent-emerald-500"
              />
              <span title={t('ai.form.territoriesHint')}>{t('ai.form.territories')}</span>
            </label>
          </fieldset>
        )}

        {(baseMap === 'world' || baseMap === 'europe') && (
          <fieldset className="rounded-xl border border-slate-800 bg-slate-950/80 p-2">
            <legend className="flex items-center gap-1 px-1 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
              <Flag className="h-3 w-3 text-emerald-400" />
              {t('ai.form.breakUpHeading')}
            </legend>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
              {visibleBreakUpOptions.map(({ id, labelKey, hintKey, checked, onChange }) => (
                <label key={id} className="flex cursor-pointer items-center gap-1.5 text-slate-300">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={s.isGenerating}
                    onChange={(e) => onChange(e.target.checked)}
                    className="h-3.5 w-3.5 accent-emerald-500"
                  />
                  <span title={t(hintKey)}>{t(labelKey)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <p
          className={`text-[10px] ${overRegionLimit ? 'font-semibold text-amber-300' : 'text-slate-500'}`}
        >
          {t('ai.form.regionBudget', { count: regionCount, limit: AI_REGION_LIMIT })}
        </p>

        {overRegionLimit && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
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
              s.isGenerating || s.prompt.trim().length < 3 || overRegionLimit
            }
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 px-3 py-2 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 disabled:opacity-45"
          >
            {s.isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t('ai.form.generating', { completed: s.completed, total: s.total })}
              </>
            ) : (
              <>
                <Wand2 className="h-3.5 w-3.5" />
                {isCountyLevel
                  ? baseMap === 'us_counties'
                    ? t('ai.form.generateAllCounties')
                    : t('ai.form.generateCounties', { state: countyStateName(baseMap) })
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
              className="inline-flex items-center gap-1 rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/25"
            >
              <Square className="h-3 w-3 fill-current" />
              {t('common.stop')}
            </button>
          )}
        </div>
      </form>
    </>
  );
}
