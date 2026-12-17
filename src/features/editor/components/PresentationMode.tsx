import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import type { WorldGeometryBundle } from '@/geo/useWorldGeometry';
import { trapDialogTabKey } from '@/lib/dialogFocus';
import { MapCanvas } from './MapCanvas';
import { t } from '@/i18n';

interface PresentationModeProps {
  open: boolean;
  geometry: WorldGeometryBundle | null;
  onClose: () => void;
}

/**
 * Full-viewport presentation view of the current map. A modal dialog keeps the editor behind it
 * inert and focus inside the map until Escape or the top-right close button dismisses it.
 */
export function PresentationMode({ open, geometry, onClose }: PresentationModeProps) {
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

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={(event) => trapDialogTabKey(event, dialogRef.current)}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-ink-950 p-0 text-paper-dim"
    >
      <h2 id={titleId} className="sr-only">
        {t('editor.presentation.dialogHeading')}
      </h2>
      {open && (
        <div className="relative flex h-full w-full flex-col">
          {geometry ? (
            <MapCanvas geometry={geometry} focusRequest={null} presentation />
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-warm-400">
              {t('common.loadingGeometry')}
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('editor.presentation.exit')}
            title={t('editor.presentation.exit')}
            className="btn btn-outline absolute end-3 top-3 z-30 h-10 w-10 bg-ink-950/90 p-0 shadow-xl backdrop-blur-md"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </dialog>
  );
}
