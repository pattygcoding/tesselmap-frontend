import { useMemo, useState } from 'react';
import { Bookmark, Search, X } from 'lucide-react';
import { AppBrand } from '@/components/AppBrand';
import { AppFooter } from '@/components/AppFooter';
import { MapImportButton } from '@/components/MapImportButton';
import { MapImportErrorBanner } from '@/components/MapImportErrorBanner';
import type { BaseMapId } from '@/lib/contract/mapContract';
import {
  filterGallerySections,
  type GalleryTypeFilter,
} from '@/lib/galleryFilter';
import {
  GALLERY_SECTIONS,
  type GalleryCardId,
  type GallerySectionId,
} from '@/lib/gallerySections';
import { usePageTitle } from '@/lib/usePageTitle';
import { useAiGenerationStore } from '@/features/ai/useAiGenerationStore';
import { AuthControl } from '@/features/auth/AuthControl';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { MapPreview, MapTypeListItem } from './MapTypeCard';
import { MoreMapsBanner } from './MoreMapsBanner';
import { t, type MessageKey } from '@/i18n';

const FILTER_CHIP =
  'inline-flex min-h-8 items-center border px-2.5 text-[11px] font-semibold transition';
const FILTER_CHIP_ACTIVE = 'border-mean-500/50 bg-mean-500/15 text-mean-200';
const FILTER_CHIP_INACTIVE =
  'border-ink-700 bg-ink-950 text-warm-400 hover:border-ink-600 hover:text-paper';

const TYPE_FILTERS: ReadonlyArray<{ id: GalleryTypeFilter; labelKey: MessageKey }> = [
  { id: 'all', labelKey: 'maps.filterAllTypes' },
  { id: 'country', labelKey: 'maps.filterCountry' },
  { id: 'regional', labelKey: 'maps.filterRegional' },
  { id: 'historical', labelKey: 'maps.filterHistorical' },
];

const REGION_FILTERS: ReadonlyArray<{ id: GallerySectionId | 'all'; labelKey: MessageKey }> = [
  { id: 'all', labelKey: 'maps.filterAllRegions' },
  ...GALLERY_SECTIONS.map((section) => ({ id: section.id, labelKey: section.titleKey })),
];

interface MapGalleryPageProps {
  onOpenHome: () => void;
  onOpenWorldMap: () => void;
  onOpenUsStatesMap: () => void;
  onOpenUsHistoryMap: () => void;
  onOpenUsCanadaMap: () => void;
  onOpenCanadaMap: () => void;
  onOpenBahamasMap: () => void;
  onOpenBrazilMap: () => void;
  onOpenArgentinaMap: () => void;
  onOpenChileMap: () => void;
  onOpenColombiaMap: () => void;
  onOpenChinaMap: () => void;
  onOpenAustraliaMap: () => void;
  onOpenUkMap: () => void;
  onOpenUkraineMap: () => void;
  onOpenMexicoMap: () => void;
  onOpenIndiaMap: () => void;
  onOpenIndonesiaMap: () => void;
  onOpenRussiaMap: () => void;
  onOpenFranceMap: () => void;
  onOpenGermanyMap: () => void;
  onOpenItalyMap: () => void;
  onOpenJapanMap: () => void;
  onOpenSpainMap: () => void;
  onOpenSouthAfricaMap: () => void;
  onOpenEgyptMap: () => void;
  onOpenEuropeMap: () => void;
  onOpenSouthAmericaMap: () => void;
  onOpenNorthAmericaMap: () => void;
  onOpenCaribbeanMap: () => void;
  onOpenAfricaMap: () => void;
  onOpenAsiaMap: () => void;
  onOpenBangladeshMap: () => void;
  onOpenMiddleEastMap: () => void;
  onOpenKyrgyzstanMap: () => void;
  onOpenPakistanMap: () => void;
  onOpenNorthKoreaMap: () => void;
  onOpenTurkeyMap: () => void;
  onOpenNorwayMap: () => void;
  onOpenSwedenMap: () => void;
  onOpenNetherlandsMap: () => void;
  onOpenNewZealandMap: () => void;
  onOpenPolandMap: () => void;
  onOpenSouthKoreaMap: () => void;
  onOpenOceaniaMap: () => void;
  onOpenCounties: () => void;
  onOpenTerritories: () => void;
  onOpenSavedMaps: () => void;
  onMapImported: (baseMap: BaseMapId) => void;
}

export function MapGalleryPage({
  onOpenHome,
  onOpenWorldMap,
  onOpenUsStatesMap,
  onOpenUsHistoryMap,
  onOpenUsCanadaMap,
  onOpenCanadaMap,
  onOpenBahamasMap,
  onOpenBrazilMap,
  onOpenArgentinaMap,
  onOpenChileMap,
  onOpenColombiaMap,
  onOpenChinaMap,
  onOpenAustraliaMap,
  onOpenUkMap,
  onOpenUkraineMap,
  onOpenMexicoMap,
  onOpenIndiaMap,
  onOpenIndonesiaMap,
  onOpenRussiaMap,
  onOpenFranceMap,
  onOpenGermanyMap,
  onOpenItalyMap,
  onOpenJapanMap,
  onOpenSpainMap,
  onOpenSouthAfricaMap,
  onOpenEgyptMap,
  onOpenEuropeMap,
  onOpenSouthAmericaMap,
  onOpenNorthAmericaMap,
  onOpenCaribbeanMap,
  onOpenAfricaMap,
  onOpenAsiaMap,
  onOpenBangladeshMap,
  onOpenMiddleEastMap,
  onOpenKyrgyzstanMap,
  onOpenPakistanMap,
  onOpenNorthKoreaMap,
  onOpenTurkeyMap,
  onOpenNorwayMap,
  onOpenSwedenMap,
  onOpenNetherlandsMap,
  onOpenNewZealandMap,
  onOpenPolandMap,
  onOpenSouthKoreaMap,
  onOpenOceaniaMap,
  onOpenCounties,
  onOpenTerritories,
  onOpenSavedMaps,
  onMapImported,
}: MapGalleryPageProps) {
  usePageTitle(t('pageTitles.gallery'));
  const [importError, setImportError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<GallerySectionId | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<GalleryTypeFilter>('all');
  const isGenerating = useAiGenerationStore((s) => s.isGenerating);
  const filtered = useMemo(
    () => filterGallerySections({ query, section: sectionFilter, type: typeFilter }, t),
    [query, sectionFilter, typeFilter],
  );
  const hasActiveFilters =
    query.trim().length > 0 || sectionFilter !== 'all' || typeFilter !== 'all';
  const clearFilters = () => {
    setQuery('');
    setSectionFilter('all');
    setTypeFilter('all');
  };
  // Typed record: every gallery card must have an open handler (enforced by the compiler).
  const openByCard: Readonly<Record<GalleryCardId, () => void>> = {
    world: onOpenWorldMap,
    africa: onOpenAfricaMap,
    south_africa: onOpenSouthAfricaMap,
    egypt: onOpenEgyptMap,
    asia: onOpenAsiaMap,
    bangladesh: onOpenBangladeshMap,
    china: onOpenChinaMap,
    india: onOpenIndiaMap,
    indonesia: onOpenIndonesiaMap,
    japan: onOpenJapanMap,
    middle_east: onOpenMiddleEastMap,
    kyrgyzstan: onOpenKyrgyzstanMap,
    pakistan: onOpenPakistanMap,
    north_korea: onOpenNorthKoreaMap,
    turkey: onOpenTurkeyMap,
    norway: onOpenNorwayMap,
    sweden: onOpenSwedenMap,
    netherlands: onOpenNetherlandsMap,
    new_zealand: onOpenNewZealandMap,
    poland: onOpenPolandMap,
    south_korea: onOpenSouthKoreaMap,
    europe: onOpenEuropeMap,
    france: onOpenFranceMap,
    germany: onOpenGermanyMap,
    italy: onOpenItalyMap,
    russia: onOpenRussiaMap,
    spain: onOpenSpainMap,
    uk: onOpenUkMap,
    ukraine: onOpenUkraineMap,
    north_america: onOpenNorthAmericaMap,
    bahamas: onOpenBahamasMap,
    canada: onOpenCanadaMap,
    caribbean: onOpenCaribbeanMap,
    mexico: onOpenMexicoMap,
    us_states: onOpenUsStatesMap,
    us_history: onOpenUsHistoryMap,
    us_canada: onOpenUsCanadaMap,
    us_counties: onOpenCounties,
    us_territories: onOpenTerritories,
    oceania: onOpenOceaniaMap,
    australia: onOpenAustraliaMap,
    south_america: onOpenSouthAmericaMap,
    argentina: onOpenArgentinaMap,
    brazil: onOpenBrazilMap,
    chile: onOpenChileMap,
    colombia: onOpenColombiaMap,
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950 text-paper-dim">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-ink-700 px-4 py-2.5">
        <AppBrand subtitle={t('app.tagline')} onOpenHome={onOpenHome} />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSavedMaps}
            aria-label={t('savedMaps.galleryLink')}
            title={t('savedMaps.galleryLink')}
            className="btn btn-outline h-8 px-2.5 py-0 font-medium"
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('savedMaps.galleryLink')}</span>
          </button>
          <MapImportButton
            disabled={isGenerating}
            onError={setImportError}
            onImported={(doc) => {
              useMapEditorStore.getState().stageImportedDocument(doc);
              useAiGenerationStore.getState().resetGenerationState();
              setImportError(null);
              onMapImported(doc.baseMap);
            }}
          />
          <AuthControl />
        </div>
      </header>

      {importError && (
        <MapImportErrorBanner
          message={importError}
          onDismiss={() => setImportError(null)}
        />
      )}

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
          <div className="max-w-2xl space-y-2">
            <p className="eyebrow">{t('maps.eyebrow')}</p>
            <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em] text-paper">
              {t('maps.heading')}
            </h1>
            <p className="text-sm leading-relaxed text-warm-400">{t('maps.subheading')}</p>
          </div>

          <div className="mt-8 border border-ink-700 bg-ink-900 p-3 sm:p-4">
            <div className="relative max-w-xl">
              <Search
                className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-warm-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('maps.searchPlaceholder')}
                aria-label={t('maps.searchAria')}
                className="field h-9 w-full ps-8 pe-10 text-xs [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={t('maps.clearSearch')}
                  title={t('maps.clearSearch')}
                  className="btn btn-ghost absolute end-1.5 top-1/2 h-7 w-7 -translate-y-1/2 p-0"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="micro-label me-1 w-full sm:w-auto">{t('maps.filterRegion')}</span>
                {REGION_FILTERS.map((option) => {
                  const active = sectionFilter === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSectionFilter(option.id)}
                      className={`${FILTER_CHIP} ${
                        active ? FILTER_CHIP_ACTIVE : FILTER_CHIP_INACTIVE
                      }`}
                    >
                      {t(option.labelKey)}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="micro-label me-1 w-full sm:w-auto">{t('maps.filterType')}</span>
                {TYPE_FILTERS.map((option) => {
                  const active = typeFilter === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTypeFilter(option.id)}
                      className={`${FILTER_CHIP} ${
                        active ? FILTER_CHIP_ACTIVE : FILTER_CHIP_INACTIVE
                      }`}
                    >
                      {t(option.labelKey)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-warm-400" aria-live="polite">
                {t('maps.resultCount', {
                  visible: filtered.visibleCount,
                  total: filtered.totalCount,
                })}
              </p>
              {filtered.visibleCount > 0 && hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn btn-ghost h-7 px-2 text-[11px]"
                >
                  {t('maps.clearFilters')}
                </button>
              )}
            </div>
          </div>

          {filtered.sections.map(({ section, cards }) => (
            <section
              key={section.id}
              aria-labelledby={`gallery-${section.id}`}
              className="mt-8"
            >
              <h2
                id={`gallery-${section.id}`}
                className="border-b border-ink-700 pb-2 text-[11px] font-bold tracking-[0.16em] text-warm-400 uppercase"
              >
                {t(section.titleKey)}
              </h2>
              <ul className="mt-3 divide-y divide-ink-800 border border-ink-700 bg-ink-900">
                {cards.map((card) => (
                  <MapTypeListItem
                    key={card.id}
                    headingLevel={3}
                    preview={
                      <MapPreview
                        baseMap={card.previewBaseMap}
                        ariaLabel={t(card.previewAriaKey)}
                        variant="thumbnail"
                      />
                    }
                    name={t(card.nameKey)}
                    flagCode={card.flagCode}
                    description={t(card.descriptionKey)}
                    actionLabel={t(card.actionKey)}
                    onOpen={openByCard[card.id]}
                  />
                ))}
              </ul>
            </section>
          ))}

          {filtered.sections.length === 0 && (
            <div className="mt-8 border border-ink-700 bg-ink-900 p-6 text-center">
              <p className="text-sm font-semibold text-paper">{t('maps.noResultsTitle')}</p>
              <p className="mt-1 text-xs leading-relaxed text-warm-400">
                {t('maps.noResultsBody')}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="btn btn-outline mt-3 h-8 px-3 py-0"
              >
                {t('maps.clearFilters')}
              </button>
            </div>
          )}

          <MoreMapsBanner />
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
