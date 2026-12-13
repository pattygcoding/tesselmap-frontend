import { useState } from 'react';
import { Layers } from 'lucide-react';
import { AppBrand } from '../../components/AppBrand';
import { AppFooter } from '../../components/AppFooter';
import { MapImportButton } from '../../components/MapImportButton';
import { MapImportErrorBanner } from '../../components/MapImportErrorBanner';
import type { BaseMapId } from '../../lib/contract/mapContract';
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
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
              {t('maps.eyebrow')}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white">{t('maps.heading')}</h1>
            <p className="text-sm leading-relaxed text-slate-400">{t('maps.subheading')}</p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <MapTypeCard
              preview={<MapPreview baseMap="world" ariaLabel={t('maps.previewAria')} />}
              name={t('maps.worldName')}
              meta={t('maps.worldMeta')}
              description={t('maps.worldDescription')}
              actionLabel={t('maps.openWorld')}
              onOpen={onOpenWorldMap}
            />
            <MapTypeCard
              preview={<MapPreview baseMap="us_states" ariaLabel={t('maps.previewUsAria')} />}
              name={t('maps.usName')}
              meta={t('maps.usMeta')}
              description={t('maps.usDescription')}
              actionLabel={t('maps.openUsStates')}
              onOpen={onOpenUsStatesMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="us_canada"
                  ariaLabel={t('maps.previewUsCanadaAria')}
                />
              }
              name={t('maps.usCanadaName')}
              meta={t('maps.usCanadaMeta')}
              description={t('maps.usCanadaDescription')}
              actionLabel={t('maps.openUsCanada')}
              onOpen={onOpenUsCanadaMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="canada"
                  ariaLabel={t('maps.previewCanadaAria')}
                />
              }
              name={t('maps.canadaName')}
              meta={t('maps.canadaMeta')}
              description={t('maps.canadaDescription')}
              actionLabel={t('maps.openCanada')}
              onOpen={onOpenCanadaMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="brazil"
                  ariaLabel={t('maps.previewBrazilAria')}
                />
              }
              name={t('maps.brazilName')}
              meta={t('maps.brazilMeta')}
              description={t('maps.brazilDescription')}
              actionLabel={t('maps.openBrazil')}
              onOpen={onOpenBrazilMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="argentina"
                  ariaLabel={t('maps.previewArgentinaAria')}
                />
              }
              name={t('maps.argentinaName')}
              meta={t('maps.argentinaMeta')}
              description={t('maps.argentinaDescription')}
              actionLabel={t('maps.openArgentina')}
              onOpen={onOpenArgentinaMap}
            />
            <MapTypeCard
              preview={
                <MapPreview baseMap="china" ariaLabel={t('maps.previewChinaAria')} />
              }
              name={t('maps.chinaName')}
              meta={t('maps.chinaMeta')}
              description={t('maps.chinaDescription')}
              actionLabel={t('maps.openChina')}
              onOpen={onOpenChinaMap}
            />
            <MapTypeCard
              preview={
                <MapPreview baseMap="australia" ariaLabel={t('maps.previewAustraliaAria')} />
              }
              name={t('maps.australiaName')}
              meta={t('maps.australiaMeta')}
              description={t('maps.australiaDescription')}
              actionLabel={t('maps.openAustralia')}
              onOpen={onOpenAustraliaMap}
            />
            <MapTypeCard
              preview={<MapPreview baseMap="uk" ariaLabel={t('maps.previewUkAria')} />}
              name={t('maps.ukName')}
              meta={t('maps.ukMeta')}
              description={t('maps.ukDescription')}
              actionLabel={t('maps.openUk')}
              onOpen={onOpenUkMap}
            />
            <MapTypeCard
              preview={<MapPreview baseMap="mexico" ariaLabel={t('maps.previewMexicoAria')} />}
              name={t('maps.mexicoName')}
              meta={t('maps.mexicoMeta')}
              description={t('maps.mexicoDescription')}
              actionLabel={t('maps.openMexico')}
              onOpen={onOpenMexicoMap}
            />
            <MapTypeCard
              preview={<MapPreview baseMap="india" ariaLabel={t('maps.previewIndiaAria')} />}
              name={t('maps.indiaName')}
              meta={t('maps.indiaMeta')}
              description={t('maps.indiaDescription')}
              actionLabel={t('maps.openIndia')}
              onOpen={onOpenIndiaMap}
            />
            <MapTypeCard
              preview={<MapPreview baseMap="russia" ariaLabel={t('maps.previewRussiaAria')} />}
              name={t('maps.russiaName')}
              meta={t('maps.russiaMeta')}
              description={t('maps.russiaDescription')}
              actionLabel={t('maps.openRussia')}
              onOpen={onOpenRussiaMap}
            />
            <MapTypeCard
              preview={<MapPreview baseMap="italy" ariaLabel={t('maps.previewItalyAria')} />}
              name={t('maps.italyName')}
              meta={t('maps.italyMeta')}
              description={t('maps.italyDescription')}
              actionLabel={t('maps.openItaly')}
              onOpen={onOpenItalyMap}
            />
            <MapTypeCard
              preview={<MapPreview baseMap="japan" ariaLabel={t('maps.previewJapanAria')} />}
              name={t('maps.japanName')}
              meta={t('maps.japanMeta')}
              description={t('maps.japanDescription')}
              actionLabel={t('maps.openJapan')}
              onOpen={onOpenJapanMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="south_africa"
                  ariaLabel={t('maps.previewSouthAfricaAria')}
                />
              }
              name={t('maps.southAfricaName')}
              meta={t('maps.southAfricaMeta')}
              description={t('maps.southAfricaDescription')}
              actionLabel={t('maps.openSouthAfrica')}
              onOpen={onOpenSouthAfricaMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="north_america"
                  ariaLabel={t('maps.previewNorthAmericaAria')}
                />
              }
              name={t('maps.northAmericaName')}
              meta={t('maps.northAmericaMeta')}
              description={t('maps.northAmericaDescription')}
              actionLabel={t('maps.openNorthAmerica')}
              onOpen={onOpenNorthAmericaMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="caribbean"
                  ariaLabel={t('maps.previewCaribbeanAria')}
                />
              }
              name={t('maps.caribbeanName')}
              meta={t('maps.caribbeanMeta')}
              description={t('maps.caribbeanDescription')}
              actionLabel={t('maps.openCaribbean')}
              onOpen={onOpenCaribbeanMap}
            />
            <MapTypeCard
              preview={<MapPreview baseMap="europe" ariaLabel={t('maps.previewEuropeAria')} />}
              name={t('maps.europeName')}
              meta={t('maps.europeMeta')}
              description={t('maps.europeDescription')}
              actionLabel={t('maps.openEurope')}
              onOpen={onOpenEuropeMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="south_america"
                  ariaLabel={t('maps.previewSouthAmericaAria')}
                />
              }
              name={t('maps.southAmericaName')}
              meta={t('maps.southAmericaMeta')}
              description={t('maps.southAmericaDescription')}
              actionLabel={t('maps.openSouthAmerica')}
              onOpen={onOpenSouthAmericaMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="africa"
                  ariaLabel={t('maps.previewAfricaAria')}
                />
              }
              name={t('maps.africaName')}
              meta={t('maps.africaMeta')}
              description={t('maps.africaDescription')}
              actionLabel={t('maps.openAfrica')}
              onOpen={onOpenAfricaMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="asia"
                  ariaLabel={t('maps.previewAsiaAria')}
                />
              }
              name={t('maps.asiaName')}
              meta={t('maps.asiaMeta')}
              description={t('maps.asiaDescription')}
              actionLabel={t('maps.openAsia')}
              onOpen={onOpenAsiaMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="middle_east"
                  ariaLabel={t('maps.previewMiddleEastAria')}
                />
              }
              name={t('maps.middleEastName')}
              meta={t('maps.middleEastMeta')}
              description={t('maps.middleEastDescription')}
              actionLabel={t('maps.openMiddleEast')}
              onOpen={onOpenMiddleEastMap}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="oceania"
                  ariaLabel={t('maps.previewOceaniaAria')}
                />
              }
              name={t('maps.oceaniaName')}
              meta={t('maps.oceaniaMeta')}
              description={t('maps.oceaniaDescription')}
              actionLabel={t('maps.openOceania')}
              onOpen={onOpenOceaniaMap}
            />
            <MapTypeCard
              preview={<MapPreview baseMap="us_counties_ca" ariaLabel={t('maps.previewCountiesAria')} />}
              name={t('maps.countiesName')}
              meta={t('maps.countiesMeta')}
              description={t('maps.countiesDescription')}
              actionLabel={t('maps.openCounties')}
              onOpen={onOpenCounties}
            />
            <MapTypeCard
              preview={
                <MapPreview
                  baseMap="us_territories_pr"
                  ariaLabel={t('maps.previewTerritoriesAria')}
                />
              }
              name={t('maps.territoriesName')}
              meta={t('maps.territoriesMeta')}
              description={t('maps.territoriesDescription')}
              actionLabel={t('maps.openTerritories')}
              onOpen={onOpenTerritories}
            />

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
