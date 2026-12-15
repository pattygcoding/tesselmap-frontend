import { useLayoutEffect, useCallback, useEffect, useState } from 'react';
import { Globe, Layers, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useWorldGeometry } from '../../geo/useWorldGeometry';
import type { BaseMapId } from '../../lib/contract/mapContract';
import { AppFooter } from '../../components/AppFooter';
import { MapImportErrorBanner } from '../../components/MapImportErrorBanner';
import { useMapEditorStore } from './store/useMapEditorStore';
import { EditorHeader } from './components/EditorHeader';
import { MapCanvas } from './components/MapCanvas';
import { LegendPanel } from './components/LegendPanel';
import { CountriesPanel } from './components/CountriesPanel';
import { StylePanel } from './components/StylePanel';
import { AiPromptPanel } from '../ai/AiPromptPanel';
import { AiLoadingOverlay } from '../ai/AiLoadingOverlay';
import type { FocusRequest } from './components/useMapZoom';
import { t, type MessageKey } from '../../i18n';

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
}

export function EditorPage({ mapType, onBackToMaps, onOpenHome }: EditorPageProps) {
  const docBaseMap = useMapEditorStore((s) => s.doc.baseMap);

  // Switch to (and load) this map type's draft before paint, so the previous map type's
  // geometry never flashes or gets fetched.
  useLayoutEffect(() => {
    if (docBaseMap !== mapType) {
      useMapEditorStore.getState().loadMapDocument(mapType);
    }
  }, [docBaseMap, mapType]);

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

  return <EditorWorkspace mapType={mapType} onBackToMaps={onBackToMaps} onOpenHome={onOpenHome} />;
}

interface EditorWorkspaceProps {
  mapType: BaseMapId;
  onBackToMaps: () => void;
  onOpenHome: () => void;
}

function EditorWorkspace({ mapType, onBackToMaps, onOpenHome }: EditorWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('prompt');
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const projection = useMapEditorStore((s) => s.doc.projection);
  const showUsStates = useMapEditorStore((s) => s.doc.display.showUsStates);
  const showCanadaProvinces = useMapEditorStore((s) => s.doc.display.showCanadaProvinces);
  const showUkNations = useMapEditorStore((s) => s.doc.display.showUkNations);
  const showAustraliaStates = useMapEditorStore((s) => s.doc.display.showAustraliaStates);
  const showUsTerritories = useMapEditorStore((s) => s.doc.display.showUsTerritories);
  const undo = useMapEditorStore((s) => s.undo);
  const redo = useMapEditorStore((s) => s.redo);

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
        onOpenPrompt={() => setActiveTab('prompt')}
        onBackToMaps={onBackToMaps}
        onOpenHome={onOpenHome}
        onImportError={setImportError}
      />

      {importError && (
        <MapImportErrorBanner
          message={importError}
          onDismiss={() => setImportError(null)}
        />
      )}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Sidebar: AI Prompt / Legend / Countries & Microstates / Map Style */}
        <aside className="flex max-h-[56vh] w-full shrink-0 flex-col border-b border-ink-700 bg-ink-900 lg:max-h-none lg:w-80 lg:border-r lg:border-b-0 xl:w-96">
          <nav className="grid grid-cols-4 gap-1 border-b border-ink-700 bg-ink-950 p-1.5">
            {TABS.map(({ id, labelKey, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-pressed={activeTab === id}
                className={`inline-flex items-center justify-center gap-1 border px-1 py-2 text-[10px] font-bold tracking-[0.06em] uppercase transition ${
                  activeTab === id
                    ? 'border-mean-500/50 bg-mean-500/15 text-mean-200'
                    : 'border-transparent text-warm-400 hover:bg-ink-850 hover:text-paper'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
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

        {/* Main World Map Viewport */}
        <main className="relative flex min-h-0 flex-1 flex-col">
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
        </main>
      </div>

      <AppFooter />
    </div>
  );
}
