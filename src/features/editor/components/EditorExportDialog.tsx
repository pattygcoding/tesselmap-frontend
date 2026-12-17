import { useEffect, useId, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileCode2,
  FileImage,
  FileJson,
  Image as ImageIcon,
  Loader2,
  X,
} from 'lucide-react';
import { trapDialogTabKey } from '@/lib/dialogFocus';
import { t, type MessageKey } from '@/i18n';

interface EditorExportDialogProps {
  disabled: boolean;
  exporting: boolean;
  onExportJson: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onExportJpeg: () => void;
}

const ITEM_CLASS =
  'flex w-full items-start gap-2.5 border border-ink-700 bg-ink-950 px-3 py-2.5 text-start transition hover:border-mean-500/60 disabled:cursor-not-allowed disabled:opacity-50';

interface ExportItem {
  id: string;
  labelKey: MessageKey;
  hintKey: MessageKey;
  icon: typeof FileJson;
  badgeKey?: MessageKey;
  run: () => void;
}

/**
 * Single export surface for every format (map JSON, SVG, PNG, JPEG), rendered as a modal dialog
 * so the format list, hints, and the re-importable JSON badge fit on desktop and 360 px mobile
 * without covering other editor controls.
 */
export function EditorExportDialog({
  disabled,
  exporting,
  onExportJson,
  onExportSvg,
  onExportPng,
  onExportJpeg,
}: EditorExportDialogProps) {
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

  const items: ExportItem[] = [
    {
      id: 'json',
      labelKey: 'editor.export.jsonLabel',
      hintKey: 'editor.export.jsonHint',
      icon: FileJson,
      badgeKey: 'editor.export.jsonBadge',
      run: onExportJson,
    },
    {
      id: 'svg',
      labelKey: 'editor.export.svgLabel',
      hintKey: 'editor.export.svgHint',
      icon: FileCode2,
      run: onExportSvg,
    },
    {
      id: 'png',
      labelKey: 'editor.export.pngLabel',
      hintKey: 'editor.export.pngHint',
      icon: FileImage,
      run: onExportPng,
    },
    {
      id: 'jpeg',
      labelKey: 'editor.export.jpegLabel',
      hintKey: 'editor.export.jpegHint',
      icon: ImageIcon,
      run: onExportJpeg,
    },
  ];

  const close = () => setOpen(false);

  const choose = (run: () => void) => {
    close();
    run();
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="btn btn-primary h-8 px-3 py-0"
      >
        {exporting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {exporting ? t('common.exporting') : t('editor.export.trigger')}
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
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
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto border border-ink-600 bg-ink-900 p-0 text-paper-dim shadow-2xl backdrop:bg-ink-950/80"
      >
        <div aria-hidden="true" className="h-1.5 bg-mean-500" />
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-bold tracking-tight text-paper">
                {t('editor.export.menuHeading')}
              </h2>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={t('editor.export.close')}
              title={t('editor.export.close')}
              className="btn btn-ghost h-8 w-8 shrink-0 p-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {items.map(({ id, labelKey, hintKey, icon: Icon, badgeKey, run }) => (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => choose(run)}
                className={ITEM_CLASS}
              >
                <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mean-300" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-paper">
                    {t(labelKey)}
                    {badgeKey && <span className="chip chip-accent">{t(badgeKey)}</span>}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-warm-400">
                    {t(hintKey)}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <p className="mt-4 border-t border-ink-800 pt-3 text-[11px] leading-snug text-warm-400">
            {t('credits.exportDialogNote')}
          </p>
        </div>
      </dialog>
    </>
  );
}
