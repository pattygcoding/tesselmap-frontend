import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppBrand } from '../../components/AppBrand';
import { AppFooter } from '../../components/AppFooter';
import { MapImportButton } from '../../components/MapImportButton';
import { MapImportErrorBanner } from '../../components/MapImportErrorBanner';
import type { BaseMapId } from '../../lib/contract/mapContract';
import { TERRITORY_MAPS, type CountyBaseMapId } from '../../geo/usCounties';
import { usePageTitle } from '../../lib/usePageTitle';
import { useAiGenerationStore } from '../ai/useAiGenerationStore';
import { AuthControl } from '../auth/AuthControl';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import { MapPreview, MapTypeCard } from './MapTypeCard';
import { MoreMapsBanner } from './MoreMapsBanner';
import { t } from '../../i18n';

interface TerritoryGalleryPageProps {
  onOpenHome: () => void;
  onBackToMaps: () => void;
  onOpenTerritoryMap: (baseMap: CountyBaseMapId) => void;
  onMapImported: (baseMap: BaseMapId) => void;
}

export function TerritoryGalleryPage({
  onOpenHome,
  onBackToMaps,
  onOpenTerritoryMap,
  onMapImported,
}: TerritoryGalleryPageProps) {
  usePageTitle(t('pageTitles.territories'));
  const [importError, setImportError] = useState<string | null>(null);
  const isGenerating = useAiGenerationStore((s) => s.isGenerating);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950 text-paper-dim">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-ink-700 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToMaps}
            aria-label={t('maps.territories.back')}
            title={t('maps.territories.back')}
            className="btn btn-outline h-8 w-8 p-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <AppBrand subtitle={t('app.tagline')} onOpenHome={onOpenHome} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
        <MapImportErrorBanner message={importError} onDismiss={() => setImportError(null)} />
      )}

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
          <div className="max-w-2xl space-y-2">
            <p className="eyebrow">{t('maps.territories.eyebrow')}</p>
            <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em] text-paper">
              {t('maps.territories.heading')}
            </h1>
            <p className="text-sm leading-relaxed text-warm-400">
              {t('maps.territories.subheading')}
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {TERRITORY_MAPS.map((territoryMap) => {
              const territoryName = t(territoryMap.nameKey);
              return (
                <MapTypeCard
                  key={territoryMap.baseMap}
                  preview={
                    <MapPreview
                      baseMap={territoryMap.baseMap}
                      ariaLabel={t('maps.territories.previewAria', {
                        territory: territoryName,
                      })}
                    />
                  }
                  name={territoryName}
                  flagCode={territoryMap.stateCode.toLowerCase()}
                  description={t(territoryMap.descriptionKey)}
                  actionLabel={t('maps.territories.openTerritory', {
                    territory: territoryName,
                  })}
                  onOpen={() => onOpenTerritoryMap(territoryMap.baseMap)}
                />
              );
            })}
          </div>

          <MoreMapsBanner />
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
