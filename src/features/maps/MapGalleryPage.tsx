import { useState, type ReactNode } from 'react';
import { ArrowRight, Globe2, Layers } from 'lucide-react';
import { AppBrand } from '../../components/AppBrand';
import { AppFooter } from '../../components/AppFooter';
import { MapImportButton } from '../../components/MapImportButton';
import { MapImportErrorBanner } from '../../components/MapImportErrorBanner';
import {
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  useWorldGeometry,
} from '../../geo/useWorldGeometry';
import type { BaseMapId } from '../../lib/contract/mapContract';
import { NO_SUBDIVISIONS } from '../../lib/subdivisions';
import { useAiGenerationStore } from '../ai/useAiGenerationStore';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import { t } from '../../i18n';

interface MapGalleryPageProps {
  onOpenWorldMap: () => void;
  onOpenUsStatesMap: () => void;
  onOpenEuropeMap: () => void;
  onMapImported: (baseMap: BaseMapId) => void;
}

function MapPreview({ baseMap, ariaLabel }: { baseMap: BaseMapId; ariaLabel: string }) {
  const { geometry } = useWorldGeometry('naturalEarth1', NO_SUBDIVISIONS, baseMap);

  return (
    <div className="relative border-b border-slate-800 bg-[#07130D]">
      {geometry ? (
        <svg
          viewBox={`0 0 ${MAP_VIEWBOX_WIDTH} ${MAP_VIEWBOX_HEIGHT}`}
          role="img"
          aria-label={ariaLabel}
          className="h-44 w-full"
        >
          <g fill="#94A3B8" stroke="#0B1220" strokeWidth={0.7} strokeLinejoin="round">
            {geometry.countries.map((country) => (
              <path key={country.iso3} d={country.d} />
            ))}
          </g>
          {geometry.microstatePins.map((pin) => (
            <circle key={pin.iso3} cx={pin.x} cy={pin.y} r={1.4} fill="#CBD5E1" />
          ))}
        </svg>
      ) : (
        <div className="flex h-44 items-center justify-center">
          <Globe2 className="h-8 w-8 animate-pulse text-slate-700" />
        </div>
      )}
    </div>
  );
}

interface MapTypeCardProps {
  preview: ReactNode;
  name: string;
  meta: string;
  description: string;
  actionLabel: string;
  onOpen: () => void;
}

function MapTypeCard({ preview, name, meta, description, actionLabel, onOpen }: MapTypeCardProps) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
      {preview}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white">{name}</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">{meta}</p>
          </div>
          <span className="shrink-0 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            {t('maps.available')}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">{description}</p>
        <button
          type="button"
          onClick={onOpen}
          className="mt-auto inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}

export function MapGalleryPage({
  onOpenWorldMap,
  onOpenUsStatesMap,
  onOpenEuropeMap,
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
              preview={<MapPreview baseMap="europe" ariaLabel={t('maps.previewEuropeAria')} />}
              name={t('maps.europeName')}
              meta={t('maps.europeMeta')}
              description={t('maps.europeDescription')}
              actionLabel={t('maps.openEurope')}
              onOpen={onOpenEuropeMap}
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
