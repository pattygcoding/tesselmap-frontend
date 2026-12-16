import { useEffect, useId, useRef } from 'react';
import { ArrowRight, Construction } from 'lucide-react';
import { t } from '../../i18n';
import { trapDialogTabKey } from '../../lib/dialogFocus';

interface LandingWipDialogProps {
  open: boolean;
  onClose: () => void;
  /** Closes the notice and opens the map gallery. */
  onOpenGallery: () => void;
}

/**
 * Work-in-progress notice shown when the landing page mounts. Native <dialog> supplies the
 * focus trap and background inertness; Escape and a backdrop click both dismiss it.
 */
export function LandingWipDialog({ open, onClose, onOpenGallery }: LandingWipDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const welcomeId = useId();

  const close = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    onClose();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // showModal() makes the page inert but does not stop the document under it from scrolling.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const points = [t('landing.wip.p1'), t('landing.wip.p2'), t('landing.wip.p3')];

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={welcomeId}
      onKeyDown={(event) => trapDialogTabKey(event, dialogRef.current)}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto border border-ink-600 bg-ink-900 p-0 text-paper-dim shadow-2xl backdrop:bg-ink-950/80"
    >
      <div aria-hidden="true" className="h-1.5 bg-mean-500" />
      <div className="p-5 sm:p-7">
        <p className="inline-flex items-center gap-1.5 border border-mean-500/40 bg-mean-500/10 px-2 py-1 text-xs font-bold tracking-[0.14em] text-mean-200 uppercase">
          <Construction className="h-3.5 w-3.5" aria-hidden="true" />
          {t('landing.wip.tag')}
        </p>
        <h2 id={titleId} className="mt-4 text-2xl font-extrabold tracking-tight text-paper">
          {t('landing.wip.title')}
        </h2>
        <p id={welcomeId} className="mt-3 text-sm leading-relaxed text-paper-muted">
          {t('landing.wip.welcome')}
        </p>

        <ul className="mt-4 space-y-2 border-t border-ink-700 pt-4 text-sm leading-relaxed text-warm-400">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-2.5">
              <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-mean-400" />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row-reverse sm:justify-start">
          <button type="button" autoFocus onClick={close} className="btn btn-primary px-3 py-2">
            {t('landing.wip.confirm')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenGallery}
            className="btn btn-outline px-3 py-2"
          >
            {t('landing.wip.gallery')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
