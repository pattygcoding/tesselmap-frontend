import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppBrand } from '../../components/AppBrand';
import { AppFooter } from '../../components/AppFooter';
import { MapImportButton } from '../../components/MapImportButton';
import { MapImportErrorBanner } from '../../components/MapImportErrorBanner';
import type { BaseMapId } from '../../lib/contract/mapContract';
import { COUNTY_MAPS, type CountyBaseMapId } from '../../geo/usCounties';
import { usePageTitle } from '../../lib/usePageTitle';
import { useAiGenerationStore } from '../ai/useAiGenerationStore';
import { AuthControl } from '../auth/AuthControl';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import { MapPreview, MapTypeCard } from './MapTypeCard';
import { MoreMapsBanner } from './MoreMapsBanner';
import { t } from '../../i18n';

interface CountyGalleryPageProps {
  onOpenHome: () => void;
  onBackToMaps: () => void;
  onOpenCountyMap: (baseMap: CountyBaseMapId) => void;
  onMapImported: (baseMap: BaseMapId) => void;
}

export function CountyGalleryPage({
  onOpenHome,
  onBackToMaps,
  onOpenCountyMap,
  onMapImported,
}: CountyGalleryPageProps) {
  usePageTitle(t('pageTitles.counties'));
  const [importError, setImportError] = useState<string | null>(null);
  const isGenerating = useAiGenerationStore((s) => s.isGenerating);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950 text-paper-dim">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-ink-700 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToMaps}
            aria-label={t('maps.counties.back')}
            title={t('maps.counties.back')}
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
            <p className="eyebrow">{t('maps.counties.eyebrow')}</p>
            <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em] text-paper">
              {t('maps.counties.heading')}
            </h1>
            <p className="text-sm leading-relaxed text-warm-400">
              {t('maps.counties.subheading')}
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="us_counties"
                  ariaLabel={t('maps.counties.previewAllAria')}
                />
              }
              name={t('maps.counties.allName')}
              flagCode="us"
              description={t('maps.counties.allDescription')}
              actionLabel={t('maps.counties.openAll')}
              onOpen={() => onOpenCountyMap('us_counties')}
            />
            {COUNTY_MAPS.map((countyMap) => {
              const stateName = t(countyMap.nameKey);
              return (
                <MapTypeCard
                  key={countyMap.baseMap}
                  preview={
                    <MapPreview
                      baseMap={countyMap.baseMap}
                      ariaLabel={t('maps.counties.previewAria', { state: stateName })}
                    />
                  }
                  name={stateName}
                  flagCode="us"
                  description={t(countyMap.descriptionKey)}
                  actionLabel={t('maps.counties.openState', { state: stateName })}
                  onOpen={() => onOpenCountyMap(countyMap.baseMap)}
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
