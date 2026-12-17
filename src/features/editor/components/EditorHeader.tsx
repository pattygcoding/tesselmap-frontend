import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Eraser,
  Hand,
  Lock,
  MousePointerClick,
  Paintbrush,
  Presentation,
  Redo2,
  Trash2,
  Undo2,
} from 'lucide-react';
import { AppBrand } from '@/components/AppBrand';
import { ClearMapConfirmDialog } from '@/components/ConfirmDialog';
import { MapImportButton } from '@/components/MapImportButton';
import { AuthControl } from '@/features/auth/AuthControl';
import { useAuthDialogStore } from '@/features/auth/useAuthDialogStore';
import { useAuthStore } from '@/features/auth/useAuthStore';
import type { WorldGeometryBundle } from '@/geo/useWorldGeometry';
import type { CanonicalMapDocument } from '@/lib/contract/mapContract';
import { countyMapForBaseMap } from '@/geo/usCounties';
import { downloadMapJson } from '@/lib/mapFile';
import { useAiGenerationStore } from '@/features/ai/useAiGenerationStore';
import { SaveMapDialog } from '@/features/savedMaps/SaveMapDialog';
import type { SavedMapSummary } from '@/features/savedMaps/savedMapsApi';
import { composeExportSvg } from '@/features/editor/export/composeExportSvg';
import {
  downloadSvgString,
  exportSvgAsJpeg,
  exportSvgAsPng,
  slugifyFilename,
} from '@/features/editor/export/downloadExport';
import { useMapEditorStore, type EditorTool } from '@/features/editor/store/useMapEditorStore';
import { EditorExportDialog } from './EditorExportDialog';
import { EditorHeaderMenu } from './EditorHeaderMenu';
import { t, type MessageKey } from '@/i18n';

interface EditorHeaderProps {
  geometry: WorldGeometryBundle | null;
  onPresent: () => void;
  onBackToMaps: () => void;
  onOpenHome: () => void;
  onImportError: (message: string | null) => void;
  onSaved: (record: SavedMapSummary) => void;
}

const TOOLS: { id: EditorTool; labelKey: MessageKey; icon: typeof Paintbrush }[] = [
  { id: 'paint', labelKey: 'editor.header.toolPaint', icon: Paintbrush },
  { id: 'erase', labelKey: 'editor.header.toolErase', icon: Eraser },
  { id: 'grab', labelKey: 'editor.header.toolGrab', icon: Hand },
  { id: 'inspect', labelKey: 'editor.header.toolInspect', icon: MousePointerClick },
];

export function EditorHeader({
  geometry,
  onPresent,
  onBackToMaps,
  onOpenHome,
  onImportError,
  onSaved,
}: EditorHeaderProps) {
  const [exporting, setExporting] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const undoButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const saveButtonRef = useRef<HTMLButtonElement | null>(null);
  const saveReturnFocusRef = useRef<HTMLElement | null>(null);
  const clearReturnFocusRef = useRef<HTMLElement | null>(null);
  const clearFromMenuRef = useRef(false);

  const doc = useMapEditorStore((s) => s.doc);
  const activeTool = useMapEditorStore((s) => s.activeTool);
  const session = useAuthStore((s) => s.session);
  const signedIn = session === 'signedIn';
  const openAuthDialog = useAuthDialogStore((s) => s.openAuthDialog);
  const canUndo = useMapEditorStore((s) => s.past.length > 0);
  const canRedo = useMapEditorStore((s) => s.future.length > 0);
  const paintedCount = useMapEditorStore((s) => Object.keys(s.doc.regions).length);
  const setActiveTool = useMapEditorStore((s) => s.setActiveTool);
  const undo = useMapEditorStore((s) => s.undo);
  const redo = useMapEditorStore((s) => s.redo);
  const clearAllRegions = useMapEditorStore((s) => s.clearAllRegions);
  const isGenerating = useAiGenerationStore((s) => s.isGenerating);

  const runImageExport = async (
    exporter: (svg: string, filename: string) => Promise<void>,
  ): Promise<void> => {
    if (!geometry || exporting) return;
    setExporting(true);
    try {
      await exporter(
        composeExportSvg({ doc, geometry, includeWatermark: true }),
        slugifyFilename(doc.title),
      );
    } finally {
      setExporting(false);
    }
  };

  const onPng = () => runImageExport((svg, filename) => exportSvgAsPng(svg, filename, 2));
  const onJpeg = () => runImageExport((svg, filename) => exportSvgAsJpeg(svg, filename, 2));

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
        : doc.baseMap === 'us_history'
          ? t('maps.usHistoryName')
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
                                : doc.baseMap === 'spain'
                                  ? t('maps.spainName')
                                : doc.baseMap === 'france'
                                  ? t('maps.franceName')
                                : doc.baseMap === 'chile'
                                  ? t('maps.chileName')
                                : doc.baseMap === 'bahamas'
                                  ? t('maps.bahamasName')
                                : doc.baseMap === 'indonesia'
                                  ? t('maps.indonesiaName')
                                : doc.baseMap === 'bangladesh'
                                  ? t('maps.bangladeshName')
                                : doc.baseMap === 'egypt'
                                  ? t('maps.egyptName')
                                : doc.baseMap === 'colombia'
                                  ? t('maps.colombiaName')
                                : doc.baseMap === 'germany'
                                  ? t('maps.germanyName')
                                : doc.baseMap === 'ukraine'
                                  ? t('maps.ukraineName')
                                : doc.baseMap === 'pakistan'
                                  ? t('maps.pakistanName')
                                : doc.baseMap === 'south_korea'
                                  ? t('maps.southKoreaName')
                                : doc.baseMap === 'north_korea'
                                  ? t('maps.northKoreaName')
                                : doc.baseMap === 'kyrgyzstan'
                                  ? t('maps.kyrgyzstanName')
                                : doc.baseMap === 'turkey'
                                  ? t('maps.turkeyName')
                                : doc.baseMap === 'norway'
                                  ? t('maps.norwayName')
                                : doc.baseMap === 'sweden'
                                  ? t('maps.swedenName')
                                : doc.baseMap === 'netherlands'
                                  ? t('maps.netherlandsName')
                                : doc.baseMap === 'new_zealand'
                                  ? t('maps.newZealandName')
                                : doc.baseMap === 'poland'
                                  ? t('maps.polandName')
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

  const onImported = (imported: CanonicalMapDocument) => {
    useMapEditorStore.getState().importDocument(imported);
    useAiGenerationStore.getState().resetGenerationState();
    onImportError(null);
  };

  const openClearDialog = (returnFocus: HTMLElement | null, fromMenu = false) => {
    clearReturnFocusRef.current = returnFocus;
    clearFromMenuRef.current = fromMenu;
    setConfirmingClear(true);
  };

  const openSaveDialog = (returnFocus: HTMLElement | null) => {
    if (!signedIn) {
      openAuthDialog();
      return;
    }
    saveReturnFocusRef.current = returnFocus;
    setSaveOpen(true);
  };

  const renderTools = (className: string) => (
    <div className={`flex items-center border border-ink-700 bg-ink-900 p-0.5 ${className}`}>
      {TOOLS.map(({ id, labelKey, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => setActiveTool(id)}
          aria-pressed={activeTool === id}
          className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 px-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase transition lg:h-7 lg:flex-none lg:px-2.5 ${
            activeTool === id
              ? 'bg-mean-500 text-white'
              : 'text-warm-400 hover:bg-ink-850 hover:text-paper'
          }`}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {t(labelKey)}
        </button>
      ))}
    </div>
  );

  const renderHistory = (undoRef?: React.RefObject<HTMLButtonElement | null>) => (
    <div className="flex items-center border border-ink-700 bg-ink-900 p-0.5">
      <button
        ref={undoRef}
        type="button"
        disabled={!canUndo}
        onClick={undo}
        title={t('editor.header.undoHint')}
        aria-label={t('editor.header.undoHint')}
        className="btn btn-ghost h-9 w-9 p-0 lg:h-7 lg:w-7"
      >
        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        disabled={!canRedo}
        onClick={redo}
        title={t('editor.header.redoHint')}
        aria-label={t('editor.header.redoHint')}
        className="btn btn-ghost h-9 w-9 p-0 lg:h-7 lg:w-7"
      >
        <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <header className="shrink-0 border-b border-ink-700 bg-ink-950">
      <div className="flex items-center gap-2 px-3 py-2 sm:px-4 lg:justify-between lg:gap-4 lg:py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 lg:flex-none">
          <button
            type="button"
            onClick={onBackToMaps}
            aria-label={t('editor.header.backToMaps')}
            title={t('editor.header.backToMaps')}
            className="btn btn-outline h-8 w-8 shrink-0 p-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <AppBrand
            subtitle={t('editor.header.paintedCount', { count: paintedCount })}
            subtitleClassName="hidden sm:block"
            onOpenHome={onOpenHome}
          />
        </div>

        {/* Desktop primary actions: present, export, and the account stay beside the title. */}
        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            disabled={!geometry || isGenerating}
            onClick={onPresent}
            title={t('editor.presentation.enterHint')}
            className="btn btn-outline h-8 px-2.5 py-0 font-medium"
          >
            <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
            {t('editor.presentation.enter')}
          </button>

          <EditorExportDialog
            disabled={!geometry || isGenerating || exporting}
            exporting={exporting}
            onExportJson={onSaveJson}
            onExportSvg={onSvg}
            onExportPng={onPng}
            onExportJpeg={onJpeg}
          />
          <AuthControl />
        </div>

        {/* Mobile primary actions */}
        <div className="ms-auto flex shrink-0 items-center gap-1.5 lg:hidden">
          <AuthControl />
          <EditorExportDialog
            disabled={!geometry || isGenerating || exporting}
            exporting={exporting}
            onExportJson={onSaveJson}
            onExportSvg={onSvg}
            onExportPng={onPng}
            onExportJpeg={onJpeg}
          />
          <EditorHeaderMenu
            triggerRef={menuTriggerRef}
            paintedCount={paintedCount}
            disabled={isGenerating}
            signedIn={signedIn}
            onSave={() => {
              if (signedIn) openSaveDialog(menuTriggerRef.current);
              else openAuthDialog();
            }}
            onClear={() => openClearDialog(menuTriggerRef.current, true)}
            onPresent={onPresent}
            canPresent={Boolean(geometry)}
            onImported={onImported}
            onImportError={onImportError}
            expectedBaseMap={doc.baseMap}
          />
        </div>
      </div>

      {/* Desktop workbar: creation and map-management actions grouped below the title row. */}
      <div className="hidden flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-ink-800 px-4 py-1.5 lg:flex">
        {renderTools('')}
        {renderHistory(undoButtonRef)}

        <div aria-hidden="true" className="h-5 w-px bg-ink-700" />

        <button
          type="button"
          disabled={paintedCount === 0}
          onClick={() => openClearDialog(undoButtonRef.current)}
          title={t('editor.header.clearHint')}
          aria-label={t('editor.header.clearHint')}
          className="btn btn-outline h-8 px-2.5 py-0 font-medium hover:border-red-500/40 hover:text-red-300"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('common.clear')}</span>
        </button>

        <div className="ms-auto flex items-center gap-2">
          <MapImportButton
            expectedBaseMap={doc.baseMap}
            disabled={isGenerating}
            label={t('maps.import.importShort')}
            onImported={onImported}
            onError={onImportError}
          />

          {signedIn ? (
            <button
              ref={saveButtonRef}
              type="button"
              disabled={isGenerating}
              onClick={() => openSaveDialog(saveButtonRef.current)}
              title={t('saveMap.actionHint')}
              aria-label={t('saveMap.actionHint')}
              className="btn btn-outline h-8 px-2.5 py-0 font-medium"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('saveMap.action')}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isGenerating}
              onClick={openAuthDialog}
              title={t('saveMap.signInHint')}
              aria-label={t('saveMap.signInHint')}
              className="btn btn-outline h-8 px-2.5 py-0 font-medium"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('saveMap.signInAction')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile toolbar: tools and history stay one tap away without a third header row. */}
      <div className="flex items-center gap-1.5 border-t border-ink-800 px-3 py-1.5 lg:hidden">
        {renderTools('flex-1')}
        {renderHistory()}
      </div>

      <ClearMapConfirmDialog
        open={confirmingClear}
        returnFocusAfterConfirmRef={clearReturnFocusRef}
        returnFocusOnCloseRef={clearFromMenuRef.current ? clearReturnFocusRef : undefined}
        onCancel={() => setConfirmingClear(false)}
        onConfirm={() => {
          clearAllRegions();
          setConfirmingClear(false);
        }}
      />

      <SaveMapDialog
        open={saveOpen}
        doc={doc}
        returnFocusRef={saveReturnFocusRef}
        onClose={() => setSaveOpen(false)}
        onSaved={(record) => {
          setSaveOpen(false);
          onSaved(record);
        }}
      />
    </header>
  );
}
