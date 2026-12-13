import { useState } from 'react';
import { ArrowLeft, Layers } from 'lucide-react';
import { AppBrand } from '../../components/AppBrand';
import { AppFooter } from '../../components/AppFooter';
import { MapImportButton } from '../../components/MapImportButton';
import { MapImportErrorBanner } from '../../components/MapImportErrorBanner';
import type { BaseMapId } from '../../lib/contract/mapContract';
import {
  TERRITORY_MAPS,
  countyRegionCopy,
  type CountyBaseMapId,
} from '../../geo/usCounties';
import { useAiGenerationStore } from '../ai/useAiGenerationStore';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import { MapPreview, MapTypeCard } from './MapTypeCard';
import { t } from '../../i18n';

interface TerritoryGalleryPageProps {
  onBackToMaps: () => void;
  onOpenTerritoryMap: (baseMap: CountyBaseMapId) => void;
  onMapImported: (baseMap: BaseMapId) => void;
}

export function TerritoryGalleryPage({
  onBackToMaps,
  onOpenTerritoryMap,
  onMapImported,
}: TerritoryGalleryPageProps) {
  const [importError, setImportError] = useState<string | null>(null);
  const isGenerating = useAiGenerationStore((s) => s.isGenerating);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-slate-100">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToMaps}
            aria-label={t('maps.territories.back')}
            title={t('maps.territories.back')}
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
              {t('maps.territories.eyebrow')}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {t('maps.territories.heading')}
            </h1>
            <p className="text-sm leading-relaxed text-slate-400">
              {t('maps.territories.subheading')}
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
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
                  meta={t(countyRegionCopy(territoryMap.baseMap).countKey, {
                    count: territoryMap.countyCount,
                  })}
                  description={t(territoryMap.descriptionKey)}
                  actionLabel={t('maps.territories.openTerritory', {
                    territory: territoryName,
                  })}
                  onOpen={() => onOpenTerritoryMap(territoryMap.baseMap)}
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
