import { useState } from 'react';
import {
  Download,
  Eraser,
  Globe2,
  MousePointerClick,
  Paintbrush,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { WorldGeometryBundle } from '../../../geo/useWorldGeometry';
import { composeExportSvg } from '../export/composeExportSvg';
import { downloadSvgString, exportSvgAsPng, slugifyFilename } from '../export/downloadExport';
import { useMapEditorStore, type EditorTool } from '../store/useMapEditorStore';

interface EditorHeaderProps {
  geometry: WorldGeometryBundle | null;
}

const TOOLS: { id: EditorTool; label: string; icon: typeof Paintbrush }[] = [
  { id: 'paint', label: 'Paint', icon: Paintbrush },
  { id: 'erase', label: 'Erase', icon: Eraser },
  { id: 'inspect', label: 'Inspect', icon: MousePointerClick },
];

export function EditorHeader({ geometry }: EditorHeaderProps) {
  const [exporting, setExporting] = useState(false);

  const doc = useMapEditorStore((s) => s.doc);
  const activeTool = useMapEditorStore((s) => s.activeTool);
  const canUndo = useMapEditorStore((s) => s.past.length > 0);
  const canRedo = useMapEditorStore((s) => s.future.length > 0);
  const paintedCount = useMapEditorStore((s) => Object.keys(s.doc.regions).length);
  const setActiveTool = useMapEditorStore((s) => s.setActiveTool);
  const undo = useMapEditorStore((s) => s.undo);
  const redo = useMapEditorStore((s) => s.redo);
  const clearAllRegions = useMapEditorStore((s) => s.clearAllRegions);
  const resetMap = useMapEditorStore((s) => s.resetMap);

  const onPng = async () => {
    if (!geometry || exporting) return;
    setExporting(true);
    try {
      await exportSvgAsPng(
        composeExportSvg({ doc, geometry, includeWatermark: true }),
        slugifyFilename(doc.title),
        2,
      );
    } finally {
      setExporting(false);
    }
  };

  const onSvg = () => {
    if (!geometry) return;
    downloadSvgString(
      composeExportSvg({ doc, geometry, includeWatermark: true }),
      slugifyFilename(doc.title),
    );
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950">
          <Globe2 className="h-4 w-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight text-white">TesselMap</span>
            <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
              World Beta
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {paintedCount} labeled · Drag ocean to pan, scroll to zoom
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5">
          {TOOLS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTool(id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                activeTool === id ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5">
          <button type="button" disabled={!canUndo} onClick={undo} title="Undo (Ctrl+Z)" className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30">
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" disabled={!canRedo} onClick={redo} title="Redo (Ctrl+Y)" className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30">
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          disabled={paintedCount === 0}
          onClick={clearAllRegions}
          title="Clear all country colors"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-red-500/40 hover:text-red-300 disabled:opacity-35"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Clear</span>
        </button>

        <button type="button" onClick={resetMap} title="Reset map" className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:text-white">
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <div className="h-5 w-px bg-slate-800" />

        <button
          type="button"
          disabled={!geometry || exporting}
          onClick={onPng}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? 'Exporting…' : 'PNG'}
        </button>
        <button
          type="button"
          disabled={!geometry}
          onClick={onSvg}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white disabled:opacity-40"
        >
          SVG
        </button>
      </div>
    </header>
  );
}
