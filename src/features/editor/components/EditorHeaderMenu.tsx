import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  Bookmark,
  FileCode2,
  FileJson,
  Lock,
  MoreHorizontal,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { BaseMapId, CanonicalMapDocument } from '../../../lib/contract/mapContract';
import { MapImportButton } from '../../../components/MapImportButton';
import { t } from '../../../i18n';

interface EditorHeaderMenuProps {
  triggerRef: RefObject<HTMLButtonElement | null>;
  paintedCount: number;
  disabled: boolean;
  svgDisabled: boolean;
  signedIn: boolean;
  onSave: () => void;
  onClear: () => void;
  onReset: () => void;
  onExportJson: () => void;
  onExportSvg: () => void;
  onImported: (doc: CanonicalMapDocument) => void;
  onImportError: (message: string | null) => void;
  expectedBaseMap: BaseMapId;
}

const ITEM_CLASS =
  'flex w-full items-center gap-2 px-2.5 py-2 text-start text-xs font-medium text-paper-dim transition hover:bg-ink-850 disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Compact overflow menu for the mobile editor header. Secondary actions that have their own
 * buttons on desktop live here so the mobile header stays two short rows.
 */
export function EditorHeaderMenu({
  triggerRef,
  paintedCount,
  disabled,
  svgDisabled,
  signedIn,
  onSave,
  onClear,
  onReset,
  onExportJson,
  onExportSvg,
  onImported,
  onImportError,
  expectedBaseMap,
}: EditorHeaderMenuProps) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={t('editor.header.moreActions')}
        title={t('editor.header.moreActions')}
        aria-expanded={open}
        aria-controls="editor-header-menu"
        onClick={() => setOpen((value) => !value)}
        className="btn btn-outline h-8 w-8 p-0"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={panelRef}
          id="editor-header-menu"
          className="absolute end-0 top-full z-50 mt-1 w-56 border border-ink-600 bg-ink-950 p-1 shadow-2xl"
        >
          <p className="micro-label px-2.5 py-1.5">{t('editor.header.moreHeading')}</p>
          <button
            type="button"
            disabled={paintedCount === 0 || disabled}
            onClick={() => run(onClear)}
            className={`${ITEM_CLASS} hover:text-red-300`}
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t('editor.header.clearHint')}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => run(onReset)}
            className={ITEM_CLASS}
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t('editor.header.resetHint')}
          </button>
          <div className="my-1 h-px bg-ink-800" />
          <button
            type="button"
            disabled={disabled}
            onClick={() => run(onSave)}
            className={ITEM_CLASS}
          >
            {signedIn ? (
              <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            {signedIn ? t('saveMap.menu') : t('saveMap.signInMenu')}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => run(onExportJson)}
            className={ITEM_CLASS}
          >
            <FileJson className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t('editor.header.menuExportJson')}
          </button>
          <MapImportButton
            expectedBaseMap={expectedBaseMap}
            disabled={disabled}
            label={t('maps.import.import')}
            className={ITEM_CLASS}
            onImported={(doc) => {
              setOpen(false);
              onImported(doc);
            }}
            onError={(message) => {
              setOpen(false);
              onImportError(message);
            }}
          />
          <button
            type="button"
            disabled={svgDisabled}
            onClick={() => run(onExportSvg)}
            className={ITEM_CLASS}
          >
            <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t('editor.header.menuExportSvg')}
          </button>
        </div>
      )}
    </div>
  );
}
