import { useState } from 'react';
import { Layers } from 'lucide-react';
import { AppBrand } from '../../components/AppBrand';
import { AppFooter } from '../../components/AppFooter';
import { MapImportButton } from '../../components/MapImportButton';
import { MapImportErrorBanner } from '../../components/MapImportErrorBanner';
import type { BaseMapId } from '../../lib/contract/mapContract';
import { GALLERY_SECTIONS, type GalleryCardId } from '../../lib/gallerySections';
import { useAiGenerationStore } from '../ai/useAiGenerationStore';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import { MapPreview, MapTypeCard } from './MapTypeCard';
import { t } from '../../i18n';

interface MapGalleryPageProps {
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
  onMapImported: (baseMap: BaseMapId) => void;
}

export function MapGalleryPage({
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
  onMapImported,
}: MapGalleryPageProps) {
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
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-slate-100">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
        <AppBrand subtitle={t('app.tagline')} />
        <MapImportButton
          disabled={isGenerating}
          onError={setImportError}
          onImported={(doc) => {
            useMapEditorStore.getState().importDocument(doc);
            useAiGenerationStore.getState().resetGenerationState();
            setImportError(null);
            onMapImported(doc.baseMap);
          }}
        />
      </header>

      {importError && (
        <MapImportErrorBanner
          message={importError}
          onDismiss={() => setImportError(null)}
        />
      )}

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
              {t('maps.eyebrow')}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white">{t('maps.heading')}</h1>
            <p className="text-sm leading-relaxed text-slate-400">{t('maps.subheading')}</p>
          </div>

          {GALLERY_SECTIONS.map((section) => (
            <section
              key={section.id}
              aria-labelledby={`gallery-${section.id}`}
              className="mt-10"
            >
              <h2
                id={`gallery-${section.id}`}
                className="border-b border-slate-800 pb-2 text-lg font-bold tracking-tight text-white"
              >
                {t(section.titleKey)}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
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
                    meta={t(card.metaKey)}
                    description={t(card.descriptionKey)}
                    actionLabel={t(card.actionKey)}
                    onOpen={openByCard[card.id]}
                  />
                ))}
              </div>
            </section>
          ))}

          <aside className="mt-10 flex items-center gap-3 rounded-2xl border border-dashed border-slate-800 p-4">
            <Layers className="h-5 w-5 shrink-0 text-slate-500" />
            <div>
              <h2 className="text-sm font-semibold text-slate-200">{t('maps.moreTitle')}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{t('maps.moreBody')}</p>
            </div>
          </aside>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
