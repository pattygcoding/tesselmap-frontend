import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Eraser,
  FileJson,
  Loader2,
  MousePointerClick,
  Paintbrush,
  Redo2,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { AppBrand } from '../../../components/AppBrand';
import { ClearMapConfirmDialog } from '../../../components/ConfirmDialog';
import { MapImportButton } from '../../../components/MapImportButton';
import { AuthControl } from '../../auth/AuthControl';
import type { WorldGeometryBundle } from '../../../geo/useWorldGeometry';
import { countyMapForBaseMap } from '../../../geo/usCounties';
import { downloadMapJson } from '../../../lib/mapFile';
import { useAiGenerationStore } from '../../ai/useAiGenerationStore';
import { composeExportSvg } from '../export/composeExportSvg';
import { downloadSvgString, exportSvgAsPng, slugifyFilename } from '../export/downloadExport';
import { useMapEditorStore, type EditorTool } from '../store/useMapEditorStore';
import { t, type MessageKey } from '../../../i18n';

interface EditorHeaderProps {
  geometry: WorldGeometryBundle | null;
  onOpenPrompt?: () => void;
  onBackToMaps: () => void;
  onOpenHome: () => void;
  onImportError: (message: string | null) => void;
}

const TOOLS: { id: EditorTool; labelKey: MessageKey; icon: typeof Paintbrush }[] = [
  { id: 'paint', labelKey: 'editor.header.toolPaint', icon: Paintbrush },
  { id: 'erase', labelKey: 'editor.header.toolErase', icon: Eraser },
  { id: 'inspect', labelKey: 'editor.header.toolInspect', icon: MousePointerClick },
];

export function EditorHeader({
  geometry,
  onOpenPrompt,
  onBackToMaps,
  onOpenHome,
  onImportError,
}: EditorHeaderProps) {
  const [exporting, setExporting] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const undoButtonRef = useRef<HTMLButtonElement | null>(null);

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

  const onSaveJson = () => {
    const countyMap = countyMapForBaseMap(doc.baseMap);
    const fallback =
      doc.baseMap === 'us_states'
        ? t('maps.usName')
        : doc.baseMap === 'us_canada'
          ? t('maps.usCanadaName')
          : doc.baseMap === 'canada'
            ? t('maps.canadaName')
            : doc.baseMap === 'brazil'
              ? t('maps.brazilName')
              : doc.baseMap === 'argentina'
                ? t('maps.argentinaName')
                : doc.baseMap === 'china'
                  ? t('maps.chinaName')
                  : doc.baseMap === 'australia'
                    ? t('maps.australiaName')
                    : doc.baseMap === 'uk'
                      ? t('maps.ukName')
                      : doc.baseMap === 'mexico'
                        ? t('maps.mexicoName')
                        : doc.baseMap === 'india'
                          ? t('maps.indiaName')
                          : doc.baseMap === 'russia'
                            ? t('maps.russiaName')
                            : doc.baseMap === 'italy'
                              ? t('maps.italyName')
                              : doc.baseMap === 'japan'
                                ? t('maps.japanName')
                                : doc.baseMap === 'south_africa'
                                  ? t('maps.southAfricaName')
            : doc.baseMap === 'europe'
            ? t('maps.europeName')
          : doc.baseMap === 'south_america'
            ? t('maps.southAmericaName')
            : doc.baseMap === 'north_america'
              ? t('maps.northAmericaName')
              : doc.baseMap === 'caribbean'
                ? t('maps.caribbeanName')
                : doc.baseMap === 'africa'
                  ? t('maps.africaName')
                  : doc.baseMap === 'asia'
                    ? t('maps.asiaName')
                    : doc.baseMap === 'middle_east'
                      ? t('maps.middleEastName')
                    : doc.baseMap === 'oceania'
                      ? t('maps.oceaniaName')
              : countyMap
                ? t(countyMap.nameKey)
                : doc.baseMap === 'us_counties'
                  ? t('maps.counties.allName')
                  : t('maps.worldName');
    downloadMapJson(doc, slugifyFilename(doc.title || fallback));
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700 bg-ink-950 px-4 py-2.5">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBackToMaps}
          aria-label={t('editor.header.backToMaps')}
          title={t('editor.header.backToMaps')}
          className="btn btn-outline h-8 w-8 p-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <AppBrand
          subtitle={t('editor.header.paintedCount', { count: paintedCount })}
          onOpenHome={onOpenHome}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onOpenPrompt && (
          <button
            type="button"
            onClick={onOpenPrompt}
            className="btn btn-outline h-8 border-mean-500/40 bg-mean-500/10 px-2.5 py-0 text-mean-200 hover:border-mean-500/60 hover:bg-mean-500/20 hover:text-mean-100"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-mean-300" />
                <span>
                  {t('editor.header.aiProgress', { completed: aiCompleted, total: aiTotal })}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-mean-300" />
                <span>{t('editor.header.aiPrompt')}</span>
              </>
            )}
          </button>
        )}

        <div className="flex items-center border border-ink-700 bg-ink-900 p-0.5">
          {TOOLS.map(({ id, labelKey, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTool(id)}
              aria-pressed={activeTool === id}
              className={`inline-flex h-7 items-center gap-1.5 px-2.5 py-0 text-[11px] font-semibold tracking-[0.06em] uppercase transition ${
                activeTool === id
                  ? 'bg-mean-500 text-white'
                  : 'text-warm-400 hover:bg-ink-850 hover:text-paper'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t(labelKey)}
            </button>
          ))}
        </div>

        <div className="flex items-center border border-ink-700 bg-ink-900 p-0.5">
          <button ref={undoButtonRef} type="button" disabled={!canUndo} onClick={undo} title={t('editor.header.undoHint')} className="btn btn-ghost h-7 w-7 p-0">
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" disabled={!canRedo} onClick={redo} title={t('editor.header.redoHint')} className="btn btn-ghost h-7 w-7 p-0">
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          disabled={paintedCount === 0}
          onClick={() => setConfirmingClear(true)}
          title={t('editor.header.clearHint')}
          aria-label={t('editor.header.clearHint')}
          className="btn btn-outline h-8 px-2.5 py-0 font-medium hover:border-red-500/40 hover:text-red-300"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('common.clear')}</span>
        </button>

        <button type="button" onClick={resetMap} title={t('editor.header.resetHint')} className="btn btn-outline h-8 w-8 p-0">
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <div className="h-5 w-px bg-ink-700" />

        <button
          type="button"
          disabled={isGenerating}
          onClick={onSaveJson}
          title={t('maps.import.exportHint')}
          aria-label={t('maps.import.exportHint')}
          className="btn btn-outline h-8 px-2.5 py-0 font-medium"
        >
          <FileJson className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('maps.import.export')}</span>
        </button>
        <MapImportButton
          expectedBaseMap={doc.baseMap}
          disabled={isGenerating}
          label={t('maps.import.importShort')}
          onImported={(imported) => {
            useMapEditorStore.getState().importDocument(imported);
            useAiGenerationStore.getState().resetGenerationState();
            onImportError(null);
          }}
          onError={onImportError}
        />

        <button
          type="button"
          disabled={!geometry || exporting}
          onClick={onPng}
          className="btn btn-primary h-8 px-3 py-0"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? t('common.exporting') : t('common.png')}
        </button>
        <button
          type="button"
          disabled={!geometry}
          onClick={onSvg}
          className="btn btn-outline h-8 px-2.5 py-0 font-medium"
        >
          {t('common.svg')}
        </button>
        <AuthControl />
      </div>

      <ClearMapConfirmDialog
        open={confirmingClear}
        returnFocusAfterConfirmRef={undoButtonRef}
        onCancel={() => setConfirmingClear(false)}
        onConfirm={() => {
          clearAllRegions();
          setConfirmingClear(false);
        }}
      />
    </header>
  );
}
