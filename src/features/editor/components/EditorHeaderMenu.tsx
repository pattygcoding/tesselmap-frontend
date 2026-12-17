import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { Bookmark, Lock, MoreHorizontal, Presentation, Trash2, X } from 'lucide-react';
import type { BaseMapId, CanonicalMapDocument } from '@/lib/contract/mapContract';
import { MapImportButton } from '@/components/MapImportButton';
import { trapDialogTabKey } from '@/lib/dialogFocus';
import { t } from '@/i18n';

interface EditorHeaderMenuProps {
  triggerRef: RefObject<HTMLButtonElement | null>;
  paintedCount: number;
  disabled: boolean;
  signedIn: boolean;
  onSave: () => void;
  onClear: () => void;
  onPresent: () => void;
  canPresent: boolean;
  onImported: (doc: CanonicalMapDocument) => void;
  onImportError: (message: string | null) => void;
  expectedBaseMap: BaseMapId;
}

const ITEM_CLASS =
  'flex w-full items-center gap-2.5 border border-ink-700 bg-ink-950 px-3 py-2.5 text-start text-xs font-medium text-paper-dim transition hover:border-mean-500/60 disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Mobile overflow actions, rendered as a modal dialog so the panel never partially covers map
 * controls beneath it. Desktop keeps dedicated header buttons for these actions.
 */
export function EditorHeaderMenu({
  triggerRef,
  paintedCount,
  disabled,
  signedIn,
  onSave,
  onClear,
  onPresent,
  canPresent,
  onImported,
  onImportError,
  expectedBaseMap,
}: EditorHeaderMenuProps) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  const close = () => setOpen(false);

  const present = () => {
    setOpen(false);
    // Let this dialog close and return focus to the "More actions" trigger first, so closing
    // presentation mode restores focus there instead of an element inside the closed menu.
    window.setTimeout(() => onPresent(), 0);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={t('editor.header.moreActions')}
        title={t('editor.header.moreActions')}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="btn btn-outline h-8 w-8 p-0"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(event) => trapDialogTabKey(event, dialogRef.current)}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto border border-ink-600 bg-ink-900 p-0 text-paper-dim shadow-2xl backdrop:bg-ink-950/80"
      >
        <div aria-hidden="true" className="h-1.5 bg-mean-500" />
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id={titleId} className="text-lg font-bold tracking-tight text-paper">
              {t('editor.header.moreHeading')}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label={t('editor.header.moreActions')}
              title={t('editor.header.moreActions')}
              className="btn btn-ghost h-8 w-8 shrink-0 p-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-2">
            <button
              type="button"
              disabled={disabled || !canPresent}
              onClick={present}
              className={`${ITEM_CLASS} hover:border-mean-500/60`}
            >
              <Presentation className="h-3.5 w-3.5 shrink-0 text-mean-300" aria-hidden="true" />
              {t('editor.presentation.enter')}
            </button>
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
            <MapImportButton
              expectedBaseMap={expectedBaseMap}
              disabled={disabled}
              label={t('maps.import.import')}
              className={ITEM_CLASS}
              onImported={(doc) => run(() => onImported(doc))}
              onError={(message) => run(() => onImportError(message))}
            />
          </div>
        </div>
      </dialog>
    </>
  );
}

