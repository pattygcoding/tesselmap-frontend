import { useState } from 'react';
import type { LegendPosition, ProjectionId } from '@/lib/contract/mapContract';
import type { SubdivisionKey } from '@/lib/subdivisions';
import { EUROPE_MICROSTATE_IDS } from '@/geo/europe';
import { NORTH_AMERICA_MICROSTATE_IDS } from '@/geo/northAmerica';
import { CARIBBEAN_MICROSTATE_IDS } from '@/geo/caribbean';
import { AFRICA_MICROSTATE_IDS } from '@/geo/africa';
import { ASIA_MICROSTATE_IDS } from '@/geo/asia';
import { MIDDLE_EAST_MICROSTATE_IDS } from '@/geo/middleEast';
import { OCEANIA_MICROSTATE_IDS } from '@/geo/oceania';
import { MICROSTATES } from '@/geo/microstates';
import { US_TERRITORY_COUNT } from '@/geo/usTerritories';
import { DEFAULT_US_HISTORY_ERA, usHistoryTerritoriesForEra } from '@/geo/usHistory';
import { isCountyBaseMap, isTerritoryBaseMap, countyRegionCopy } from '@/geo/usCounties';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { ColorGradientPicker } from './ColorGradientPicker';
import { t, type MessageKey } from '@/i18n';

const PROJECTIONS: { id: ProjectionId; labelKey: MessageKey }[] = [
  { id: 'naturalEarth1', labelKey: 'editor.style.projectionNaturalEarth1' },
  { id: 'equalEarth', labelKey: 'editor.style.projectionEqualEarth' },
  { id: 'mercator', labelKey: 'editor.style.projectionMercator' },
];

const LEGEND_POSITIONS: { id: LegendPosition; labelKey: MessageKey }[] = [
  { id: 'bottom-left', labelKey: 'editor.style.legendPositionBottomLeft' },
  { id: 'bottom-right', labelKey: 'editor.style.legendPositionBottomRight' },
  { id: 'top-left', labelKey: 'editor.style.legendPositionTopLeft' },
  { id: 'top-right', labelKey: 'editor.style.legendPositionTopRight' },
];

type DisplayToggleKey =
  | 'showMicrostates'
  | 'showCountryNames'
  | 'showLegend'
  | 'showTitle'
  | 'showSubtitle'
  | 'showCaveat';

type DisplayColorKey = 'backgroundColor' | 'unassignedColor' | 'borderColor';

const SUBDIVISION_TOGGLES: ReadonlyArray<{ key: SubdivisionKey; labelKey: MessageKey }> = [
  { key: 'showUsStates', labelKey: 'editor.style.toggleShowUsStates' },
  { key: 'showCanadaProvinces', labelKey: 'editor.style.toggleShowCanadaProvinces' },
  { key: 'showUkNations', labelKey: 'editor.style.toggleShowUkNations' },
  { key: 'showAustraliaStates', labelKey: 'editor.style.toggleShowAustraliaStates' },
];

const TOGGLES: ReadonlyArray<{ key: DisplayToggleKey; labelKey: MessageKey }> = [
  { key: 'showMicrostates', labelKey: 'editor.style.toggleShowMicrostates' },
  { key: 'showCountryNames', labelKey: 'editor.style.toggleShowCountryNames' },
  { key: 'showLegend', labelKey: 'editor.style.toggleShowLegend' },
  { key: 'showTitle', labelKey: 'editor.style.toggleShowTitle' },
  { key: 'showSubtitle', labelKey: 'editor.style.toggleShowSubtitle' },
  { key: 'showCaveat', labelKey: 'editor.style.toggleShowCaveat' },
];

const COLORS: ReadonlyArray<{
  key: DisplayColorKey;
  labelKey: MessageKey;
  ariaKey: MessageKey;
}> = [
  {
    key: 'backgroundColor',
    labelKey: 'editor.style.colorOcean',
    ariaKey: 'editor.style.colorBackgroundAria',
  },
  {
    key: 'unassignedColor',
    labelKey: 'editor.style.colorUnassigned',
    ariaKey: 'editor.style.colorUnassignedAria',
  },
  {
    key: 'borderColor',
    labelKey: 'editor.style.colorBorders',
    ariaKey: 'editor.style.colorBordersAria',
  },
];

const INPUT_CLS = 'field';

export function StylePanel() {
  const doc = useMapEditorStore((s) => s.doc);
  const baseMap = doc.baseMap;
  const isCounty = isCountyBaseMap(baseMap);
  const isTerritory = isTerritoryBaseMap(baseMap);
  const hasFixedUsProjection = baseMap === 'us_states' || baseMap === 'us_history' || isCounty;
  const isUsHistoryMap = baseMap === 'us_history';
  // The territories option counts the US states map's five insets, or the era's territories.
  const territoryCount = isUsHistoryMap
    ? usHistoryTerritoriesForEra(doc.usHistoryEra ?? DEFAULT_US_HISTORY_ERA).length
    : US_TERRITORY_COUNT;
  const [openColorKey, setOpenColorKey] = useState<DisplayColorKey | null>(null);
  const setTitle = useMapEditorStore((s) => s.setTitle);
  const setSubtitle = useMapEditorStore((s) => s.setSubtitle);
  const setCaveat = useMapEditorStore((s) => s.setCaveat);
  const setProjection = useMapEditorStore((s) => s.setProjection);
  const updateDisplay = useMapEditorStore((s) => s.updateDisplay);
  const setLegendPosition = useMapEditorStore((s) => s.setLegendPosition);
  const microstatePinCount =
    baseMap === 'europe'
      ? EUROPE_MICROSTATE_IDS.size
      : baseMap === 'north_america'
        ? NORTH_AMERICA_MICROSTATE_IDS.size
        : baseMap === 'caribbean'
          ? CARIBBEAN_MICROSTATE_IDS.size
          : baseMap === 'africa'
            ? AFRICA_MICROSTATE_IDS.size
            : baseMap === 'asia'
              ? ASIA_MICROSTATE_IDS.size
              : baseMap === 'middle_east'
                ? MIDDLE_EAST_MICROSTATE_IDS.size
              : baseMap === 'oceania'
                ? OCEANIA_MICROSTATE_IDS.size
                : baseMap === 'us_canada'
                  ? 0
                  : baseMap === 'canada'
                    ? 0
                    : baseMap === 'brazil'
                      ? 0
                      : baseMap === 'argentina'
                        ? 0
                        : baseMap === 'china'
                          ? 0
                          : baseMap === 'australia'
                            ? 0
                            : baseMap === 'uk'
                              ? 0
                              : baseMap === 'mexico'
                                ? 0
                                : baseMap === 'india'
                                  ? 0
                                  : baseMap === 'russia'
                                    ? 0
                                    : baseMap === 'italy'
                                      ? 0
                                      : baseMap === 'japan'
                                        ? 0
                                        : baseMap === 'spain'
                                          ? 0
                                        : baseMap === 'france'
                                          ? 0
                                        : baseMap === 'chile'
                                          ? 0
                                        : baseMap === 'bahamas'
                                          ? 0
                                        : baseMap === 'indonesia'
                                          ? 0
                                        : baseMap === 'bangladesh'
                                          ? 0
                                        : baseMap === 'egypt'
                                          ? 0
                                        : baseMap === 'colombia'
                                          ? 0
                                        : baseMap === 'germany'
                                          ? 0
                                        : baseMap === 'ukraine'
                                          ? 0
                                        : baseMap === 'pakistan'
                                          ? 0
                                        : baseMap === 'south_korea'
                                          ? 0
                                        : baseMap === 'north_korea'
                                          ? 0
                                        : baseMap === 'kyrgyzstan'
                                          ? 0
                                        : baseMap === 'turkey'
                                          ? 0
                                        : baseMap === 'norway'
                                          ? 0
                                        : baseMap === 'sweden'
                                          ? 0
                                        : baseMap === 'netherlands'
                                          ? 0
                                        : baseMap === 'new_zealand'
                                          ? 0
                                        : baseMap === 'poland'
                                          ? 0
                                        : baseMap === 'south_africa'
                                          ? 0
                                        : baseMap === 'us_history'
                                          ? 0
                                    : baseMap === 'south_america'
                                      ? 0
                                      : MICROSTATES.length;

  return (
    <div className="space-y-4 text-xs">
      <section className="space-y-2">
        <h2 className="micro-label border-b border-ink-700 pb-1.5">
          {t('editor.style.labelsHeading')}
        </h2>
        <label className="block space-y-1">
          <span className="text-paper-muted">{t('editor.style.title')}</span>
          <input type="text" value={doc.title} onChange={(e) => setTitle(e.target.value)} className={INPUT_CLS} />
        </label>
        <label className="block space-y-1">
          <span className="text-paper-muted">{t('editor.style.subtitle')}</span>
          <input
            type="text"
            value={doc.subtitle ?? ''}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder={t('editor.style.subtitlePlaceholder')}
            className={INPUT_CLS}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-paper-muted">{t('editor.style.caveat')}</span>
          <textarea
            value={doc.caveat ?? ''}
            onChange={(e) => setCaveat(e.target.value)}
            rows={2}
            placeholder={t('editor.style.caveatPlaceholder')}
            className={`${INPUT_CLS} resize-none`}
          />
        </label>
      </section>

      <section className="space-y-2">
        <h2 className="micro-label border-b border-ink-700 pb-1.5">
          {t('editor.style.layoutHeading')}
        </h2>
        {hasFixedUsProjection ? (
          <div className="block space-y-1">
            <span className="text-paper-muted">{t('editor.style.projection')}</span>
            <div className={`${INPUT_CLS} flex items-center text-paper-muted`}>
              {isTerritory ? t('editor.style.projectionMercatorRegional') : t('editor.style.projectionAlbersUsa')}
            </div>
          </div>
        ) : (
          <label className="block space-y-1">
            <span className="text-paper-muted">{t('editor.style.projection')}</span>
            <select
              value={doc.projection}
              onChange={(e) => setProjection(e.target.value as ProjectionId)}
              className={INPUT_CLS}
            >
              {PROJECTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {t(p.labelKey)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block space-y-1">
          <span className="text-paper-muted">{t('editor.style.legendPosition')}</span>
          <select
            value={doc.display.legendPosition}
            onChange={(e) => setLegendPosition(e.target.value as LegendPosition)}
            className={INPUT_CLS}
          >
            {LEGEND_POSITIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {t(p.labelKey)}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="space-y-1.5">
        <h2 className="micro-label border-b border-ink-700 pb-1.5">
          {t('editor.style.visibilityHeading')}
        </h2>
        {TOGGLES.filter(
          ({ key }) =>
            key !== 'showMicrostates' ||
            (!isCounty &&
              baseMap !== 'us_states' &&
              baseMap !== 'us_history' &&
              microstatePinCount > 0),
        ).map(({ key, labelKey }) => (
          <label key={key} className="flex cursor-pointer items-center justify-between gap-2 py-0.5">
            <span className="text-paper-muted">
              {key === 'showCountryNames' &&
              (baseMap === 'us_states' ||
                baseMap === 'us_history' ||
                baseMap === 'brazil' ||
                baseMap === 'mexico')
                ? t('editor.style.toggleShowStateNames')
                : key === 'showCountryNames' && baseMap === 'us_canada'
                  ? t('editor.style.toggleShowUsCanadaNames')
                  : key === 'showCountryNames' && baseMap === 'canada'
                    ? t('editor.style.toggleShowCanadaProvinceNames')
                    : key === 'showCountryNames' && baseMap === 'argentina'
                      ? t('editor.style.toggleShowArgentinaProvinceNames')
                      : key === 'showCountryNames' && baseMap === 'china'
                        ? t('editor.style.toggleShowChinaRegionNames')
                        : key === 'showCountryNames' && baseMap === 'australia'
                          ? t('editor.style.toggleShowAustraliaNames')
                          : key === 'showCountryNames' && baseMap === 'uk'
                            ? t('editor.style.toggleShowUkNames')
                            : key === 'showCountryNames' && baseMap === 'india'
                              ? t('editor.style.toggleShowIndiaNames')
                              : key === 'showCountryNames' && baseMap === 'russia'
                                ? t('editor.style.toggleShowRussiaNames')
                                : key === 'showCountryNames' && baseMap === 'italy'
                                  ? t('editor.style.toggleShowItalyNames')
                                  : key === 'showCountryNames' && baseMap === 'japan'
                                    ? t('editor.style.toggleShowJapanNames')
                                    : key === 'showCountryNames' && baseMap === 'spain'
                                      ? t('editor.style.toggleShowSpainNames')
                                    : key === 'showCountryNames' && baseMap === 'france'
                                      ? t('editor.style.toggleShowFranceNames')
                                    : key === 'showCountryNames' && baseMap === 'chile'
                                      ? t('editor.style.toggleShowChileNames')
                                    : key === 'showCountryNames' && baseMap === 'bahamas'
                                      ? t('editor.style.toggleShowBahamasNames')
                                    : key === 'showCountryNames' && baseMap === 'indonesia'
                                      ? t('editor.style.toggleShowIndonesiaNames')
                                    : key === 'showCountryNames' && baseMap === 'bangladesh'
                                      ? t('editor.style.toggleShowBangladeshNames')
                                    : key === 'showCountryNames' && baseMap === 'egypt'
                                      ? t('editor.style.toggleShowEgyptNames')
                                    : key === 'showCountryNames' && baseMap === 'colombia'
                                      ? t('editor.style.toggleShowColombiaNames')
                                    : key === 'showCountryNames' && baseMap === 'germany'
                                      ? t('editor.style.toggleShowGermanyNames')
                                    : key === 'showCountryNames' && baseMap === 'ukraine'
                                      ? t('editor.style.toggleShowUkraineNames')
                                    : key === 'showCountryNames' && baseMap === 'pakistan'
                                      ? t('editor.style.toggleShowPakistanNames')
                                    : key === 'showCountryNames' && baseMap === 'south_korea'
                                      ? t('editor.style.toggleShowSouthKoreaNames')
                                    : key === 'showCountryNames' && baseMap === 'north_korea'
                                      ? t('editor.style.toggleShowNorthKoreaNames')
                                    : key === 'showCountryNames' && baseMap === 'kyrgyzstan'
                                      ? t('editor.style.toggleShowKyrgyzstanNames')
                                    : key === 'showCountryNames' && baseMap === 'turkey'
                                      ? t('editor.style.toggleShowTurkeyNames')
                                    : key === 'showCountryNames' && baseMap === 'norway'
                                      ? t('editor.style.toggleShowNorwayNames')
                                    : key === 'showCountryNames' && baseMap === 'sweden'
                                      ? t('editor.style.toggleShowSwedenNames')
                                    : key === 'showCountryNames' && baseMap === 'netherlands'
                                      ? t('editor.style.toggleShowNetherlandsNames')
                                    : key === 'showCountryNames' && baseMap === 'new_zealand'
                                      ? t('editor.style.toggleShowNewZealandNames')
                                    : key === 'showCountryNames' && baseMap === 'poland'
                                      ? t('editor.style.toggleShowPolandNames')
                                    : key === 'showCountryNames' && baseMap === 'south_africa'
                                      ? t('editor.style.toggleShowSouthAfricaNames')
                          : key === 'showCountryNames' && isCounty
                    ? t(countyRegionCopy(baseMap).nameToggleKey)
                    : t(
                        labelKey,
                        key === 'showMicrostates' ? { count: microstatePinCount } : undefined,
                      )}
            </span>
            <input
              type="checkbox"
              checked={doc.display[key]}
              onChange={(e) => updateDisplay({ [key]: e.target.checked })}
              className="h-4 w-4 accent-mean-500"
            />
          </label>
        ))}
      </section>

      {(baseMap === 'us_states' || isUsHistoryMap) && (
        <section className="space-y-1.5">
          <h2 className="micro-label border-b border-ink-700 pb-1.5">
            {t('editor.style.territoriesHeading')}
          </h2>
          <p className="text-[10px] leading-snug text-warm-400">
            {isUsHistoryMap
              ? t('editor.style.historyTerritoriesHint')
              : t('editor.style.territoriesHint')}
          </p>
          <label className="flex cursor-pointer items-center justify-between gap-2 py-0.5">
            <span className="text-paper-muted">
              {t('editor.style.toggleShowUsTerritories', { count: territoryCount })}
            </span>
            <input
              type="checkbox"
              checked={doc.display.showUsTerritories}
              disabled={isUsHistoryMap && territoryCount === 0}
              onChange={(e) => updateDisplay({ showUsTerritories: e.target.checked })}
              className="h-4 w-4 accent-mean-500"
            />
          </label>
        </section>
      )}

      {(baseMap === 'world' || baseMap === 'europe') && !isCounty && (
        <section className="space-y-1.5">
          <h2 className="micro-label border-b border-ink-700 pb-1.5">
            {t('editor.style.subdivisionsHeading')}
          </h2>
          <p className="text-[10px] leading-snug text-warm-400">
            {t('editor.style.subdivisionsHint')}
          </p>
          {SUBDIVISION_TOGGLES.filter(
            ({ key }) => baseMap === 'world' || key === 'showUkNations',
          ).map(({ key, labelKey }) => (
            <label key={key} className="flex cursor-pointer items-center justify-between gap-2 py-0.5">
              <span className="text-paper-muted">{t(labelKey)}</span>
              <input
                type="checkbox"
                checked={doc.display[key]}
                onChange={(e) => updateDisplay({ [key]: e.target.checked })}
                className="h-4 w-4 accent-mean-500"
              />
            </label>
          ))}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="micro-label border-b border-ink-700 pb-1.5">
          {t('editor.style.colorsHeading')}
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {COLORS.map(({ key, labelKey, ariaKey }) => (
            <button
              key={key}
              type="button"
              onClick={() => setOpenColorKey((prev) => (prev === key ? null : key))}
              aria-expanded={openColorKey === key}
              aria-label={t(ariaKey)}
              title={t(ariaKey)}
              className={`flex cursor-pointer flex-col items-center gap-1 border p-2 transition ${
                openColorKey === key
                  ? 'border-mean-500/60 bg-mean-500/10'
                  : 'border-ink-700 bg-ink-800 hover:border-ink-600'
              }`}
            >
              <span
                className="h-6 w-full ring-1 ring-ink-600"
                style={{ backgroundColor: doc.display[key] }}
              />
              <span className="text-[10px] text-warm-400">{t(labelKey)}</span>
            </button>
          ))}
        </div>

        {openColorKey && (
          <ColorGradientPicker
            key={openColorKey}
            value={doc.display[openColorKey]}
            onChange={(color) => updateDisplay({ [openColorKey]: color })}
            onClose={() => setOpenColorKey(null)}
          />
        )}
      </section>
    </div>
  );
}
