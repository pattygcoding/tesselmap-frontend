import { useEffect, useRef } from 'react';
import { AlertTriangle, ArrowLeft, RotateCw } from 'lucide-react';
import { AppBrand } from './AppBrand';
import { AppFooter } from './AppFooter';
import { t } from '../i18n';

interface AppErrorPageProps {
  error: Error;
  onReload: () => void;
  onBackToGallery: () => void;
}

/**
 * Full-page crash fallback. Replaces the whole app when an error boundary trips,
 * so a render failure never leaves the user on a blank white screen.
 */
export function AppErrorPage({ error, onReload, onBackToGallery }: AppErrorPageProps) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const message = error.message.trim() || t('errorPage.unknownError');

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950 text-paper-dim">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-ink-700 px-4 py-2.5">
        <AppBrand subtitle={t('app.tagline')} />
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center px-4 py-10 sm:py-14">
          <span className="inline-flex h-11 w-11 items-center justify-center border border-red-500/30 bg-red-500/10 text-red-300">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>

          <p className="mt-5 text-[11px] font-bold tracking-[0.18em] text-red-300 uppercase">
            {t('errorPage.eyebrow')}
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mt-1 text-2xl font-bold tracking-[-0.02em] text-paper outline-none sm:text-3xl"
          >
            {t('errorPage.title')}
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-warm-400">
            {t('errorPage.description')}
          </p>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onReload}
              className="btn btn-primary px-4 py-2"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('errorPage.reload')}
            </button>
            <button
              type="button"
              onClick={onBackToGallery}
              className="btn btn-outline px-4 py-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t('errorPage.backToGallery')}
            </button>
          </div>

          <details className="mt-8 border-t border-ink-700 pt-4 text-xs text-warm-400">
            <summary className="cursor-pointer font-medium text-paper-muted select-none marker:text-warm-500">
              {t('errorPage.details')}
            </summary>
            <pre className="mt-3 max-h-40 overflow-auto border border-ink-700 bg-ink-950 p-3 font-mono text-[11px] leading-relaxed break-words whitespace-pre-wrap text-paper-muted">
              {error.name}: {message}
            </pre>
          </details>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
