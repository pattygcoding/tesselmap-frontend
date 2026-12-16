import { useState } from 'react';
import { Bookmark } from 'lucide-react';
import { AppBrand } from '../../components/AppBrand';
import { AppFooter } from '../../components/AppFooter';
import { MapImportButton } from '../../components/MapImportButton';
import { MapImportErrorBanner } from '../../components/MapImportErrorBanner';
import type { BaseMapId } from '../../lib/contract/mapContract';
import { GALLERY_SECTIONS, type GalleryCardId } from '../../lib/gallerySections';
import { usePageTitle } from '../../lib/usePageTitle';
import { useAiGenerationStore } from '../ai/useAiGenerationStore';
import { AuthControl } from '../auth/AuthControl';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import { MapPreview, MapTypeCard } from './MapTypeCard';
import { MoreMapsBanner } from './MoreMapsBanner';
import { t } from '../../i18n';

interface MapGalleryPageProps {
  onOpenHome: () => void;
  onOpenWorldMap: () => void;
  onOpenUsStatesMap: () => void;
  onOpenUsCanadaMap: () => void;
  onOpenCanadaMap: () => void;
  onOpenBrazilMap: () => void;
  onOpenArgentinaMap: () => void;
  onOpenChinaMap: () => void;
  onOpenAustraliaMap: () => void;
  onOpenUkMap: () => void;
  onOpenMexicoMap: () => void;
  onOpenIndiaMap: () => void;
  onOpenRussiaMap: () => void;
  onOpenItalyMap: () => void;
  onOpenJapanMap: () => void;
  onOpenSouthAfricaMap: () => void;
  onOpenEuropeMap: () => void;
  onOpenSouthAmericaMap: () => void;
  onOpenNorthAmericaMap: () => void;
  onOpenCaribbeanMap: () => void;
  onOpenAfricaMap: () => void;
  onOpenAsiaMap: () => void;
  onOpenMiddleEastMap: () => void;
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
  onOpenUsCanadaMap,
  onOpenCanadaMap,
  onOpenBrazilMap,
  onOpenArgentinaMap,
  onOpenChinaMap,
  onOpenAustraliaMap,
  onOpenUkMap,
  onOpenMexicoMap,
  onOpenIndiaMap,
  onOpenRussiaMap,
  onOpenItalyMap,
  onOpenJapanMap,
  onOpenSouthAfricaMap,
  onOpenEuropeMap,
  onOpenSouthAmericaMap,
  onOpenNorthAmericaMap,
  onOpenCaribbeanMap,
  onOpenAfricaMap,
  onOpenAsiaMap,
  onOpenMiddleEastMap,
  onOpenOceaniaMap,
  onOpenCounties,
  onOpenTerritories,
  onOpenSavedMaps,
  onMapImported,
}: MapGalleryPageProps) {
  usePageTitle(t('pageTitles.gallery'));
  const [importError, setImportError] = useState<string | null>(null);
  const isGenerating = useAiGenerationStore((s) => s.isGenerating);
  // Typed record: every gallery card must have an open handler (enforced by the compiler).
  const openByCard: Readonly<Record<GalleryCardId, () => void>> = {
    world: onOpenWorldMap,
    africa: onOpenAfricaMap,
    south_africa: onOpenSouthAfricaMap,
    asia: onOpenAsiaMap,
    china: onOpenChinaMap,
    india: onOpenIndiaMap,
    japan: onOpenJapanMap,
    middle_east: onOpenMiddleEastMap,
    europe: onOpenEuropeMap,
    italy: onOpenItalyMap,
    russia: onOpenRussiaMap,
    uk: onOpenUkMap,
    north_america: onOpenNorthAmericaMap,
    canada: onOpenCanadaMap,
    caribbean: onOpenCaribbeanMap,
    mexico: onOpenMexicoMap,
    us_states: onOpenUsStatesMap,
    us_canada: onOpenUsCanadaMap,
    us_counties: onOpenCounties,
    us_territories: onOpenTerritories,
    oceania: onOpenOceaniaMap,
    australia: onOpenAustraliaMap,
    south_america: onOpenSouthAmericaMap,
    argentina: onOpenArgentinaMap,
    brazil: onOpenBrazilMap,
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

          {GALLERY_SECTIONS.map((section) => (
            <section
              key={section.id}
              aria-labelledby={`gallery-${section.id}`}
              className="mt-10"
            >
              <h2
                id={`gallery-${section.id}`}
                className="border-b border-ink-700 pb-2 text-[11px] font-bold tracking-[0.16em] text-warm-400 uppercase"
              >
                {t(section.titleKey)}
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                {section.cards.map((card) => (
                  <MapTypeCard
                    key={card.id}
                    headingLevel={3}
                    preview={
                      <MapPreview
                        baseMap={card.previewBaseMap}
                        ariaLabel={t(card.previewAriaKey)}
                      />
                    }
                    name={t(card.nameKey)}
                    flagCode={card.flagCode}
                    description={t(card.descriptionKey)}
                    actionLabel={t(card.actionKey)}
                    onOpen={openByCard[card.id]}
                  />
                ))}
              </div>
            </section>
          ))}

          <MoreMapsBanner />
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
