import { useCallback, useEffect, useState } from 'react';
import { Globe, Layers, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useWorldGeometry } from './geo/useWorldGeometry';
import { useMapEditorStore } from './features/editor/store/useMapEditorStore';
import { EditorHeader } from './features/editor/components/EditorHeader';
import { MapCanvas } from './features/editor/components/MapCanvas';
import { LegendPanel } from './features/editor/components/LegendPanel';
import { CountriesPanel } from './features/editor/components/CountriesPanel';
import { StylePanel } from './features/editor/components/StylePanel';
import { AiPromptPanel } from './features/ai/AiPromptPanel';
import { AiLoadingOverlay } from './features/ai/AiLoadingOverlay';
import type { FocusRequest } from './features/editor/components/useMapZoom';
import { APP_VERSION } from './lib/version';
import { t, type MessageKey } from './i18n';

type SidebarTab = 'prompt' | 'legend' | 'countries' | 'style';

const TABS: { id: SidebarTab; labelKey: MessageKey; icon: typeof Layers }[] = [
  { id: 'prompt', labelKey: 'tabs.prompt', icon: Sparkles },
  { id: 'legend', labelKey: 'tabs.legend', icon: Layers },
  { id: 'countries', labelKey: 'tabs.countries', icon: Globe },
  { id: 'style', labelKey: 'tabs.style', icon: SlidersHorizontal },
];

export function App() {
  const [activeTab, setActiveTab] = useState<SidebarTab>('prompt');
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);

  const projection = useMapEditorStore((s) => s.doc.projection);
  const showUsStates = useMapEditorStore((s) => s.doc.display.showUsStates);
  const showCanadaProvinces = useMapEditorStore((s) => s.doc.display.showCanadaProvinces);
  const showUkNations = useMapEditorStore((s) => s.doc.display.showUkNations);
  const showAustraliaStates = useMapEditorStore((s) => s.doc.display.showAustraliaStates);
  const undo = useMapEditorStore((s) => s.undo);
  const redo = useMapEditorStore((s) => s.redo);

  const { geometry, loading, error } = useWorldGeometry(projection, {
    showUsStates,
    showCanadaProvinces,
    showUkNations,
    showAustraliaStates,
  });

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
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-slate-100">
      <EditorHeader geometry={geometry} onOpenPrompt={() => setActiveTab('prompt')} />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Sidebar: AI Prompt / Legend / Countries & Microstates / Map Style */}
        <aside className="flex max-h-[46vh] w-full shrink-0 flex-col border-b border-slate-800 bg-slate-900/95 lg:max-h-none lg:w-80 lg:border-r lg:border-b-0 xl:w-96">
          <nav className="grid grid-cols-4 gap-1 border-b border-slate-800 bg-slate-950/70 p-2">
            {TABS.map(({ id, labelKey, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  activeTab === id
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t(labelKey)}</span>
              </button>
            ))}
          </nav>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3.5">
            {activeTab === 'prompt' && <AiPromptPanel onSelectCountry={handleFocusRegion} />}
            {activeTab === 'legend' && <LegendPanel />}
            {activeTab === 'countries' && geometry && (
              <CountriesPanel geometry={geometry} onFocusRegion={handleFocusRegion} />
            )}
            {activeTab === 'style' && <StylePanel />}
          </div>
        </aside>

        {/* Main World Map Viewport */}
        <main className="relative flex min-h-0 flex-1 flex-col">
          {loading && (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
              {t('common.loadingGeometry')}
            </div>
          )}
          {error && (
            <div className="flex flex-1 items-center justify-center p-6 text-sm text-red-400">
              {error}
            </div>
          )}
          {geometry && <MapCanvas geometry={geometry} focusRequest={focusRequest} />}
          <AiLoadingOverlay />
        </main>
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-800 bg-slate-950 px-4 py-1.5 text-[10px] text-slate-400">
        <span className="truncate">{t('app.name')}</span>
        <span className="shrink-0 font-mono">{t('app.versionLabel', { version: APP_VERSION })}</span>
      </footer>
    </div>
  );
}
export default App;

