import { useLayoutEffect, useCallback, useEffect, useRef, useState } from 'react';
import { Bookmark, Globe, Layers, Loader2, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useWorldGeometry } from '@/geo/useWorldGeometry';
import type { BaseMapId } from '@/lib/contract/mapContract';
import { AppFooter } from '@/components/AppFooter';
import { MapImportErrorBanner } from '@/components/MapImportErrorBanner';
import { useMapEditorStore } from './store/useMapEditorStore';
import { EditorHeader } from './components/EditorHeader';
import { MapCanvas } from './components/MapCanvas';
import { PresentationMode } from './components/PresentationMode';
import { LegendPanel } from './components/LegendPanel';
import { CountriesPanel } from './components/CountriesPanel';
import { StylePanel } from './components/StylePanel';
import { AiPromptPanel } from '@/features/ai/AiPromptPanel';
import { AiLoadingOverlay } from '@/features/ai/AiLoadingOverlay';
import { useAiGenerationStore } from '@/features/ai/useAiGenerationStore';
import type { SavedMapSummary } from '@/features/savedMaps/savedMapsApi';
import type { FocusRequest } from './components/useMapZoom';
import { usePageTitle } from '@/lib/usePageTitle';
import { t, type MessageKey } from '@/i18n';

type SidebarTab = 'prompt' | 'legend' | 'countries' | 'style';

const TABS: { id: SidebarTab; labelKey: MessageKey; icon: typeof Layers }[] = [
  { id: 'prompt', labelKey: 'tabs.prompt', icon: Sparkles },
  { id: 'legend', labelKey: 'tabs.legend', icon: Layers },
  { id: 'countries', labelKey: 'tabs.countries', icon: Globe },
  { id: 'style', labelKey: 'tabs.style', icon: SlidersHorizontal },
];

interface EditorPageProps {
  mapType: BaseMapId;
  onBackToMaps: () => void;
  onOpenHome: () => void;
  onOpenSavedMaps: () => void;
}

export function EditorPage({
  mapType,
  onBackToMaps,
  onOpenHome,
  onOpenSavedMaps,
}: EditorPageProps) {
  const docBaseMap = useMapEditorStore((s) => s.doc.baseMap);
  const docTitle = useMapEditorStore((s) => s.doc.title);
  const sessionRef = useRef<BaseMapId | null>(null);
  usePageTitle(
    t('pageTitles.editor', {
      title: docTitle.trim() || t('pageTitles.untitledMap'),
    }),
  );

  // Every editor visit starts from a fresh document for this map type: the editor holds maps in
  // memory only, so leaving and coming back resets the canvas. A document imported from a gallery
  // or opened from Saved maps is adopted once instead. The ref keeps React StrictMode's
  // development-only double effect invocation from resetting the adopted map right after it loads.
  // Runs before paint so stale geometry never flashes or loads.
  useLayoutEffect(() => {
    if (sessionRef.current === mapType) return;
    sessionRef.current = mapType;
    useMapEditorStore.getState().startEditorSession(mapType);
  }, [mapType]);

  if (docBaseMap !== mapType) {
    return (
      <div className="flex h-dvh flex-col overflow-hidden bg-ink-950 text-paper-dim">
        <div className="flex flex-1 items-center justify-center text-sm text-warm-400">
          {t('common.loadingGeometry')}
        </div>
        <AppFooter />
      </div>
    );
  }

  return <EditorWorkspace mapType={mapType} onBackToMaps={onBackToMaps} onOpenHome={onOpenHome} onOpenSavedMaps={onOpenSavedMaps} />;
}

interface EditorWorkspaceProps {
  mapType: BaseMapId;
  onBackToMaps: () => void;
  onOpenHome: () => void;
  onOpenSavedMaps: () => void;
}

function EditorWorkspace({
  mapType,
  onBackToMaps,
  onOpenHome,
  onOpenSavedMaps,
}: EditorWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('prompt');
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [savedMapNotice, setSavedMapNotice] = useState<SavedMapSummary | null>(null);
  const [presenting, setPresenting] = useState(false);

  const projection = useMapEditorStore((s) => s.doc.projection);
  const docTitle = useMapEditorStore((s) => s.doc.title);
  const showUsStates = useMapEditorStore((s) => s.doc.display.showUsStates);
  const showCanadaProvinces = useMapEditorStore((s) => s.doc.display.showCanadaProvinces);
  const showUkNations = useMapEditorStore((s) => s.doc.display.showUkNations);
  const showAustraliaStates = useMapEditorStore((s) => s.doc.display.showAustraliaStates);
  const showUsTerritories = useMapEditorStore((s) => s.doc.display.showUsTerritories);
  const usHistoryEra = useMapEditorStore((s) => s.doc.usHistoryEra ?? null);
  const undo = useMapEditorStore((s) => s.undo);
  const redo = useMapEditorStore((s) => s.redo);
  const aiGenerating = useAiGenerationStore((s) => s.isGenerating);

  const { geometry, loading, error } = useWorldGeometry(
    projection,
    {
      showUsStates,
      showCanadaProvinces,
      showUkNations,
      showAustraliaStates,
    },
    mapType,
    showUsTerritories,
    usHistoryEra,
  );

  useEffect(() => {
    setImportError(null);
  }, [mapType]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const handleFocusRegion = useCallback(
    (iso3: string) => {
      if (!geometry) return;
      const pin = geometry.microstatePins.find((p) => p.iso3 === iso3);
      if (pin) {
        setFocusRequest((prev) => ({ x: pin.x, y: pin.y, seq: (prev?.seq ?? 0) + 1 }));
      }
    },
    [geometry],
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950 text-paper-dim">
      <EditorHeader
        geometry={geometry}
        onPresent={() => setPresenting(true)}
        onBackToMaps={onBackToMaps}
        onOpenHome={onOpenHome}
        onImportError={setImportError}
        onSaved={setSavedMapNotice}
      />

      {savedMapNotice && (
        <div
          role="status"
          className="flex shrink-0 items-center gap-2 border-b border-mean-500/30 bg-mean-500/10 px-4 py-2 text-[11px] text-mean-100"
        >
          <Bookmark className="h-3.5 w-3.5 shrink-0 text-mean-300" aria-hidden="true" />
          <span className="min-w-0 flex-1 break-words">
            {t('saveMap.savedNotice', { name: savedMapNotice.name })}
          </span>
          <button
            type="button"
            onClick={onOpenSavedMaps}
            className="btn btn-ghost h-6 shrink-0 px-2 text-[11px] font-semibold text-mean-200 hover:bg-mean-500/15 hover:text-mean-100"
          >
            {t('saveMap.viewSavedMaps')}
          </button>
          <button
            type="button"
            onClick={() => setSavedMapNotice(null)}
            aria-label={t('saveMap.dismissSavedNotice')}
            title={t('saveMap.dismissSavedNotice')}
            className="btn btn-ghost h-6 w-6 shrink-0 p-0 text-mean-200 hover:bg-mean-500/15 hover:text-mean-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {importError && (
        <MapImportErrorBanner
          message={importError}
          onDismiss={() => setImportError(null)}
        />
      )}

      <div className="flex min-h-0 flex-1 flex-col sm:landscape:flex-row lg:flex-row">
        {/* Map viewport: first on mobile so the map is the focus, right of the sidebar on desktop. */}
        <main className="relative order-1 flex w-full shrink-0 flex-col sm:landscape:order-2 sm:landscape:min-h-0 sm:landscape:flex-1 lg:order-2 lg:min-h-0 lg:flex-1">
          {/* Mobile hides the on-map title overlay, so the main landmark keeps a page heading. */}
          <h1 className="sr-only lg:hidden">{docTitle.trim() || t('pageTitles.untitledMap')}</h1>
          <div className="relative flex h-[42dvh] w-full flex-col border-b border-ink-700 sm:landscape:h-auto sm:landscape:flex-1 sm:landscape:border-b-0 lg:h-auto lg:flex-1 lg:border-b-0">
            {loading && (
              <div className="flex flex-1 items-center justify-center text-sm text-warm-400">
                {t('common.loadingGeometry')}
              </div>
            )}
            {error && (
              <div className="flex flex-1 items-center justify-center p-6 text-sm text-red-300">
                {error}
              </div>
            )}
            {geometry && <MapCanvas geometry={geometry} focusRequest={focusRequest} />}
            <AiLoadingOverlay />
          </div>
        </main>

        {/* Controls: below the map on mobile, left sidebar on desktop. */}
        <aside className="order-2 flex min-h-0 w-full flex-1 flex-col bg-ink-900 sm:landscape:order-1 sm:landscape:w-80 sm:landscape:flex-none sm:landscape:border-e sm:landscape:border-ink-700 lg:order-1 lg:w-80 lg:flex-none lg:border-e lg:border-ink-700 xl:w-96">
          <nav className="grid shrink-0 grid-cols-4 gap-1 border-b border-ink-700 bg-ink-950 p-1.5">
            {TABS.map(({ id, labelKey, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-pressed={activeTab === id}
                className={`inline-flex items-center justify-center gap-0.5 border px-0.5 py-2.5 text-[10px] font-bold tracking-[0.06em] uppercase transition lg:gap-1 lg:px-0.5 lg:py-2 ${
                  activeTab === id
                    ? 'border-mean-500/50 bg-mean-500/15 text-mean-200'
                    : 'border-transparent text-warm-400 hover:bg-ink-850 hover:text-paper'
                }`}
              >
                {id === 'prompt' && aiGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{t(labelKey)}</span>
              </button>
            ))}
          </nav>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3">
            {activeTab === 'prompt' && <AiPromptPanel onSelectCountry={handleFocusRegion} />}
            {activeTab === 'legend' && <LegendPanel />}
            {activeTab === 'countries' && geometry && (
              <CountriesPanel
                geometry={geometry}
                baseMap={mapType}
                onFocusRegion={handleFocusRegion}
              />
            )}
            {activeTab === 'style' && <StylePanel />}
          </div>
        </aside>
      </div>

      <AppFooter />

      <PresentationMode
        open={presenting}
        geometry={geometry}
        onClose={() => setPresenting(false)}
      />
    </div>
  );
}
