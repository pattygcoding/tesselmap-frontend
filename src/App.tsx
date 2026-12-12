import { useCallback, useEffect, useState } from 'react';
import { Globe, Layers, SlidersHorizontal } from 'lucide-react';
import { useWorldGeometry } from './geo/useWorldGeometry';
import { useMapEditorStore } from './features/editor/store/useMapEditorStore';
import { EditorHeader } from './features/editor/components/EditorHeader';
import { MapCanvas } from './features/editor/components/MapCanvas';
import { LegendPanel } from './features/editor/components/LegendPanel';
import { CountriesPanel } from './features/editor/components/CountriesPanel';
import { StylePanel } from './features/editor/components/StylePanel';
import type { FocusRequest } from './features/editor/components/useMapZoom';

type SidebarTab = 'legend' | 'countries' | 'style';

const TABS: { id: SidebarTab; label: string; icon: typeof Layers }[] = [
  { id: 'legend', label: 'Legend', icon: Layers },
  { id: 'countries', label: 'Countries', icon: Globe },
  { id: 'style', label: 'Style', icon: SlidersHorizontal },
];

export function App() {
  const [activeTab, setActiveTab] = useState<SidebarTab>('legend');
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);

  const projection = useMapEditorStore((s) => s.doc.projection);
  const undo = useMapEditorStore((s) => s.undo);
  const redo = useMapEditorStore((s) => s.redo);

  const { geometry, loading, error } = useWorldGeometry(projection);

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
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <EditorHeader geometry={geometry} />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Sidebar: Legend / Countries & Microstates / Map Style */}
        <aside className="flex max-h-[44vh] w-full shrink-0 flex-col border-b border-slate-800 bg-slate-900/95 lg:max-h-none lg:w-80 lg:border-r lg:border-b-0 xl:w-96">
          <nav className="grid grid-cols-3 gap-1 border-b border-slate-800 bg-slate-950/70 p-2">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                  activeTab === id
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3.5">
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
              Loading world map geometry…
            </div>
          )}
          {error && (
            <div className="flex flex-1 items-center justify-center p-6 text-sm text-red-400">
              {error}
            </div>
          )}
          {geometry && <MapCanvas geometry={geometry} focusRequest={focusRequest} />}
        </main>
      </div>
    </div>
  );
}
export default App;
