import { useState } from 'react';
import {
  Download,
  Eraser,
  Globe2,
  Loader2,
  MousePointerClick,
  Paintbrush,
  Redo2,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { WorldGeometryBundle } from '../../../geo/useWorldGeometry';
import { useAiGenerationStore } from '../../ai/useAiGenerationStore';
import { composeExportSvg } from '../export/composeExportSvg';
import { downloadSvgString, exportSvgAsPng, slugifyFilename } from '../export/downloadExport';
import { useMapEditorStore, type EditorTool } from '../store/useMapEditorStore';
import { t, type MessageKey } from '../../../i18n';

interface EditorHeaderProps {
  geometry: WorldGeometryBundle | null;
  onOpenPrompt?: () => void;
}

const TOOLS: { id: EditorTool; labelKey: MessageKey; icon: typeof Paintbrush }[] = [
  { id: 'paint', labelKey: 'editor.header.toolPaint', icon: Paintbrush },
  { id: 'erase', labelKey: 'editor.header.toolErase', icon: Eraser },
  { id: 'inspect', labelKey: 'editor.header.toolInspect', icon: MousePointerClick },
];

export function EditorHeader({ geometry, onOpenPrompt }: EditorHeaderProps) {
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
  const isGenerating = useAiGenerationStore((s) => s.isGenerating);
  const aiCompleted = useAiGenerationStore((s) => s.completed);
  const aiTotal = useAiGenerationStore((s) => s.total);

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
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-green-500 text-slate-950">
          <Globe2 className="h-4 w-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight text-white">{t('app.name')}</span>
            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              {t('app.betaBadge')}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {t('editor.header.paintedCount', { count: paintedCount })}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onOpenPrompt && (
          <button
            type="button"
            onClick={onOpenPrompt}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-300" />
                <span>
                  {t('editor.header.aiProgress', { completed: aiCompleted, total: aiTotal })}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                <span>{t('editor.header.aiPrompt')}</span>
              </>
            )}
          </button>
        )}

        <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5">
          {TOOLS.map(({ id, labelKey, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTool(id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                activeTool === id ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t(labelKey)}
            </button>
          ))}
        </div>

        <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5">
          <button type="button" disabled={!canUndo} onClick={undo} title={t('editor.header.undoHint')} className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30">
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" disabled={!canRedo} onClick={redo} title={t('editor.header.redoHint')} className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-30">
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          disabled={paintedCount === 0}
          onClick={clearAllRegions}
          title={t('editor.header.clearHint')}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-red-500/40 hover:text-red-300 disabled:opacity-35"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('common.clear')}</span>
        </button>

        <button type="button" onClick={resetMap} title={t('editor.header.resetHint')} className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:text-white">
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <div className="h-5 w-px bg-slate-800" />

        <button
          type="button"
          disabled={!geometry || exporting}
          onClick={onPng}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? t('common.exporting') : t('common.png')}
        </button>
        <button
          type="button"
          disabled={!geometry}
          onClick={onSvg}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white disabled:opacity-40"
        >
          {t('common.svg')}
        </button>
      </div>
    </header>
  );
}
