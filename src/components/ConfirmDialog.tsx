import { useEffect, useId, useRef, type RefObject } from 'react';
import { AlertTriangle } from 'lucide-react';
import { t } from '../i18n';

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
    }
  }, [open, returnFocusAfterConfirmRef]);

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
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/80"
    >
      <div className="p-5">
        <div className="flex items-start gap-3">
          <span
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              isDanger
                ? 'bg-red-500/15 text-red-300 ring-1 ring-red-500/30'
                : 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-sm font-bold text-white">
              {title}
            </h2>
            <p id={descriptionId} className="mt-1 text-xs leading-relaxed text-slate-300">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              confirmedRef.current = true;
              onConfirm();
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isDanger
                ? 'bg-red-500 text-white hover:bg-red-400 focus-visible:outline-red-300'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 focus-visible:outline-emerald-300'
            }`}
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
  onConfirm,
  onCancel,
}: {
  open: boolean;
  returnFocusAfterConfirmRef?: RefObject<HTMLElement | null>;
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
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
