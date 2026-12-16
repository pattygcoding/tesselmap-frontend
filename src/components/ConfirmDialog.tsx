import { useEffect, useId, useRef, type RefObject } from 'react';
import { AlertTriangle } from 'lucide-react';
import { t } from '../i18n';
import { trapDialogTabKey } from '../lib/dialogFocus';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Destructive actions use the red treatment. */
  tone?: 'danger' | 'default';
  /**
   * Focus target after the confirm action. Use when the trigger becomes disabled
   * (e.g. Clear after the map is empty), so native focus restoration would fall to <body>.
   */
  returnFocusAfterConfirmRef?: RefObject<HTMLElement | null>;
  /**
   * Focus target after the dialog closes for any reason. Use when the trigger is removed
   * while the dialog is open (e.g. an item inside a menu that closes on selection).
   */
  returnFocusOnCloseRef?: RefObject<HTMLElement | null>;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Small native <dialog> confirmation modal. showModal() supplies the focus trap and
 * background inertness; Escape routes through the cancel event, and closing restores focus
 * to the trigger natively. Clicking the backdrop also cancels.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'default',
  returnFocusAfterConfirmRef,
  returnFocusOnCloseRef,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const confirmedRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      confirmedRef.current = false;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      if (confirmedRef.current) returnFocusAfterConfirmRef?.current?.focus();
      else returnFocusOnCloseRef?.current?.focus();
    }
  }, [open, returnFocusAfterConfirmRef, returnFocusOnCloseRef]);

  // Close only on unmount; closing in the effect cleanup above would skip the
  // confirm focus handoff because it runs before the state-change effect body.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const isDanger = tone === 'danger';

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onKeyDown={(event) => trapDialogTabKey(event, dialogRef.current)}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md border border-ink-600 bg-ink-900 p-0 text-paper-dim shadow-2xl backdrop:bg-ink-950/80"
    >
      <div className="p-5">
        <div className="flex items-start gap-3">
          <span
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center border ${
              isDanger
                ? 'border-red-500/30 bg-red-500/15 text-red-300'
                : 'border-mean-500/40 bg-mean-500/10 text-mean-300'
            }`}
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-sm font-bold text-paper">
              {title}
            </h2>
            <p id={descriptionId} className="mt-1 text-xs leading-relaxed text-warm-400">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="btn btn-outline px-3 py-1.5"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              confirmedRef.current = true;
              onConfirm();
            }}
            className={`btn px-3 py-1.5 font-bold ${isDanger ? 'btn-danger' : 'btn-primary'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** i18n wrapper for the common clear-map confirmation. */
export function ClearMapConfirmDialog({
  open,
  returnFocusAfterConfirmRef,
  returnFocusOnCloseRef,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  returnFocusAfterConfirmRef?: RefObject<HTMLElement | null>;
  returnFocusOnCloseRef?: RefObject<HTMLElement | null>;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmDialog
      open={open}
      tone="danger"
      title={t('editor.header.clearConfirmTitle')}
      description={t('editor.header.clearConfirmBody')}
      confirmLabel={t('editor.header.clearConfirmAction')}
      cancelLabel={t('editor.header.clearConfirmCancel')}
      returnFocusAfterConfirmRef={returnFocusAfterConfirmRef}
      returnFocusOnCloseRef={returnFocusOnCloseRef}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
