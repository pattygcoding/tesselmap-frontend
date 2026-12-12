import { AlertTriangle, X } from 'lucide-react';
import { t } from '../i18n';

interface MapImportErrorBannerProps {
  message: string;
  onDismiss: () => void;
}

/** Inline, dismissible error shown by the gallery or an editor when a map import fails. */
export function MapImportErrorBanner({ message, onDismiss }: MapImportErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex shrink-0 items-center gap-2 border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-[11px] text-red-200"
    >
      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-300" />
      <span className="min-w-0 flex-1 break-words">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t('common.dismiss')}
        title={t('common.dismiss')}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-red-300 transition hover:bg-red-500/20 hover:text-red-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-300"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
