import { useState } from 'react';
import { ArrowLeft, Layers } from 'lucide-react';
import { AppBrand } from '../../components/AppBrand';
import { AppFooter } from '../../components/AppFooter';
import { MapImportButton } from '../../components/MapImportButton';
import { MapImportErrorBanner } from '../../components/MapImportErrorBanner';
import type { BaseMapId } from '../../lib/contract/mapContract';
import { COUNTY_MAPS, countyRegionCopy, type CountyBaseMapId } from '../../geo/usCounties';
import { useAiGenerationStore } from '../ai/useAiGenerationStore';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import { MapPreview, MapTypeCard } from './MapTypeCard';
import { t } from '../../i18n';

interface CountyGalleryPageProps {
  onBackToMaps: () => void;
  onOpenCountyMap: (baseMap: CountyBaseMapId) => void;
  onMapImported: (baseMap: BaseMapId) => void;
}

export function CountyGalleryPage({
  onBackToMaps,
  onOpenCountyMap,
  onMapImported,
}: CountyGalleryPageProps) {
  const [importError, setImportError] = useState<string | null>(null);
  const isGenerating = useAiGenerationStore((s) => s.isGenerating);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-slate-100">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToMaps}
            aria-label={t('maps.counties.back')}
            title={t('maps.counties.back')}
            className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <AppBrand subtitle={t('app.tagline')} />
        </div>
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
        <MapImportErrorBanner message={importError} onDismiss={() => setImportError(null)} />
      )}

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
              {t('maps.counties.eyebrow')}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {t('maps.counties.heading')}
            </h1>
            <p className="text-sm leading-relaxed text-slate-400">
              {t('maps.counties.subheading')}
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="us_counties"
                  ariaLabel={t('maps.counties.previewAllAria')}
                />
              }
              name={t('maps.counties.allName')}
              meta={t('maps.counties.allMeta')}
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
                  meta={t(countyRegionCopy(countyMap.baseMap).countKey, {
                    count: countyMap.countyCount,
                  })}
                  description={t(countyMap.descriptionKey)}
                  actionLabel={t('maps.counties.openState', { state: stateName })}
                  onOpen={() => onOpenCountyMap(countyMap.baseMap)}
                />
              );
            })}

            <aside className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-800 p-4 sm:col-span-2 lg:col-span-3">
              <Layers className="h-5 w-5 shrink-0 text-slate-500" />
              <div>
                <h2 className="text-sm font-semibold text-slate-200">{t('maps.moreTitle')}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{t('maps.moreBody')}</p>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
