import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  LayoutGrid,
  Loader2,
  LogIn,
} from 'lucide-react';
import type { BaseMapId } from '@/lib/contract/mapContract';
import { AppBrand } from '@/components/AppBrand';
import { AppFooter } from '@/components/AppFooter';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { MapImportErrorBanner } from '@/components/MapImportErrorBanner';
import { parseMapFileJson } from '@/lib/mapFile';
import { usePageTitle } from '@/lib/usePageTitle';
import { t } from '@/i18n';
import { AuthControl } from '@/features/auth/AuthControl';
import { useAuthDialogStore } from '@/features/auth/useAuthDialogStore';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { useAiGenerationStore } from '@/features/ai/useAiGenerationStore';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { SavedMapCard } from './SavedMapCard';
import {
  deleteSavedMapRequest,
  fetchSavedMap,
  listSavedMaps,
  savedMapsErrorMessage,
  type SavedMapSummary,
} from './savedMapsApi';

const PAGE_SIZE = 48;

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface SavedMapsPageProps {
  onOpenHome: () => void;
  onBackToMaps: () => void;
  onOpenSavedMap: (baseMap: BaseMapId) => void;
}

/** Lists the signed-in account's snapshots and opens them through the editor import path. */
export function SavedMapsPage({
  onOpenHome,
  onBackToMaps,
  onOpenSavedMap,
}: SavedMapsPageProps) {
  usePageTitle(t('pageTitles.savedMaps'));
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const signedIn = session === 'signedIn' && user !== null;
  const openAuthDialog = useAuthDialogStore((s) => s.openAuthDialog);

  const [items, setItems] = useState<SavedMapSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState<number | null>(null);
  const [status, setStatus] = useState<LoadStatus>('idle');
  const [loadingMore, setLoadingMore] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SavedMapSummary | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  const loadFirstPage = useCallback(async () => {
    setStatus('loading');
    setErrorMessage(null);
    try {
      const data = await listSavedMaps({ limit: PAGE_SIZE, offset: 0 });
      setItems(data.items);
      setTotal(data.total);
      setLimit(data.limit);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      setErrorMessage(savedMapsErrorMessage(error, 'savedMaps.errors.load'));
    }
  }, []);

  useEffect(() => {
    if (!signedIn) {
      setStatus('idle');
      setItems([]);
      setTotal(0);
      setLimit(null);
      return;
    }
    void loadFirstPage();
  }, [signedIn, user?.uid, loadFirstPage]);

  const loadMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await listSavedMaps({ limit: PAGE_SIZE, offset: items.length });
      setItems((previous) => [...previous, ...data.items]);
      setTotal(data.total);
      setLimit(data.limit);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(savedMapsErrorMessage(error, 'savedMaps.errors.load'));
    } finally {
      setLoadingMore(false);
    }
  };

  const openSavedMap = async (record: SavedMapSummary) => {
    if (openingId) return;
    setOpeningId(record.id);
    setErrorMessage(null);
    try {
      const detail = await fetchSavedMap(record.id);
      const doc = parseMapFileJson(detail.json);
      useMapEditorStore.getState().stageImportedDocument(doc);
      useAiGenerationStore.getState().resetGenerationState();
      onOpenSavedMap(doc.baseMap);
    } catch (error) {
      setErrorMessage(savedMapsErrorMessage(error, 'savedMaps.errors.open'));
      setOpeningId(null);
    }
  };

  const confirmDelete = () => {
    const target = pendingDelete;
    setPendingDelete(null);
    if (!target) return;
    void (async () => {
      try {
        const result = await deleteSavedMapRequest(target.id);
        setItems((previous) => previous.filter((item) => item.id !== target.id));
        setTotal(result.total);
        setLimit(result.limit);
        setErrorMessage(null);
      } catch (error) {
        setErrorMessage(savedMapsErrorMessage(error, 'savedMaps.errors.delete'));
        void loadFirstPage();
      }
    })();
  };

  const usage =
    limit === null
      ? t('savedMaps.usageUnlimited', { used: total })
      : t('savedMaps.usage', { used: total, limit });

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950 text-paper-dim">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-ink-700 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToMaps}
            aria-label={t('savedMaps.backToMaps')}
            title={t('savedMaps.backToMaps')}
            className="btn btn-outline h-8 w-8 shrink-0 p-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <AppBrand subtitle={t('savedMaps.tagline')} onOpenHome={onOpenHome} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AuthControl />
        </div>
      </header>

      {errorMessage && status !== 'error' && (
        <MapImportErrorBanner
          message={errorMessage}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
          <div className="max-w-2xl space-y-2">
            <p className="eyebrow">{t('savedMaps.eyebrow')}</p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-[28px] leading-tight font-bold tracking-[-0.02em] text-paper"
            >
              {t('savedMaps.heading')}
            </h1>
            <p className="text-sm leading-relaxed text-warm-400">{t('savedMaps.subheading')}</p>
          </div>

          {!signedIn && <SignedOutPanel onSignIn={openAuthDialog} />}

          {signedIn && (status === 'idle' || status === 'loading') && <LoadingPanel />}

          {signedIn && status === 'error' && (
            <ErrorPanel
              message={errorMessage ?? t('savedMaps.errors.load')}
              onRetry={() => void loadFirstPage()}
              onBackToMaps={onBackToMaps}
            />
          )}

          {signedIn && status === 'ready' && items.length === 0 && (
            <EmptyPanel onBackToMaps={onBackToMaps} />
          )}

          {signedIn && status === 'ready' && items.length > 0 && (
            <section aria-labelledby="saved-maps-list" className="mt-10">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700 pb-2">
                <h2
                  id="saved-maps-list"
                  className="text-[11px] font-bold tracking-[0.16em] text-warm-400 uppercase"
                >
                  {t('savedMaps.listHeading')}
                </h2>
                <span className="chip chip-accent">{usage}</span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {items.map((record) => (
                  <SavedMapCard
                    key={record.id}
                    record={record}
                    opening={openingId === record.id}
                    onOpen={() => void openSavedMap(record)}
                    onDelete={() => setPendingDelete(record)}
                  />
                ))}
              </div>
              {items.length < total && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void loadMore()}
                    className="btn btn-outline px-4 py-2"
                  >
                    {loadingMore && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    {loadingMore ? t('savedMaps.loadingMore') : t('savedMaps.loadMore')}
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      </main>

      <AppFooter />

      <ConfirmDialog
        open={pendingDelete !== null}
        tone="danger"
        title={t('savedMaps.deleteTitle')}
        description={t('savedMaps.deleteBody', { name: pendingDelete?.name ?? '' })}
        confirmLabel={t('savedMaps.deleteConfirm')}
        cancelLabel={t('savedMaps.deleteCancel')}
        returnFocusAfterConfirmRef={headingRef}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function SignedOutPanel({ onSignIn }: { onSignIn: () => void }) {
  return (
    <section className="mt-10 border border-ink-700 bg-ink-900 p-6">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-mean-500/40 bg-mean-500/10 text-mean-300">
          <LogIn className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-paper">{t('savedMaps.signInTitle')}</h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-warm-400">
            {t('savedMaps.signInBody')}
          </p>
          <button type="button" onClick={onSignIn} className="btn btn-primary mt-4 px-3 py-1.5">
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            {t('savedMaps.signInAction')}
          </button>
        </div>
      </div>
    </section>
  );
}

/** Skeleton cards preserve the grid layout while the account's list loads. */
function LoadingPanel() {
  return (
    <section aria-labelledby="saved-maps-loading" className="mt-10">
      <h2 id="saved-maps-loading" className="sr-only">
        {t('savedMaps.loading')}
      </h2>
      <p role="status" className="text-xs text-warm-400">
        {t('savedMaps.loading')}
      </p>
      <div
        aria-hidden="true"
        className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
      >
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="border border-ink-700 bg-ink-900">
            <div className="h-44 animate-pulse bg-ink-850" />
            <div className="space-y-2 p-3.5">
              <div className="h-3 w-2/3 animate-pulse bg-ink-800" />
              <div className="h-3 w-1/3 animate-pulse bg-ink-800" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ErrorPanel({
  message,
  onRetry,
  onBackToMaps,
}: {
  message: string;
  onRetry: () => void;
  onBackToMaps: () => void;
}) {
  return (
    <section className="mt-10 border border-ink-700 bg-ink-900 p-6" role="alert">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-red-500/30 bg-red-500/15 text-red-300">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-paper">{t('savedMaps.loadErrorTitle')}</h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-warm-400">{message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={onRetry} className="btn btn-primary px-3 py-1.5">
              {t('common.retry')}
            </button>
            <button
              type="button"
              onClick={onBackToMaps}
              className="btn btn-outline px-3 py-1.5"
            >
              {t('savedMaps.backToMaps')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function EmptyPanel({ onBackToMaps }: { onBackToMaps: () => void }) {
  return (
    <section className="mt-10 border border-ink-700 bg-ink-900 p-6">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-mean-500/40 bg-mean-500/10 text-mean-300">
          <Bookmark className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-paper">{t('savedMaps.emptyTitle')}</h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-warm-400">
            {t('savedMaps.emptyBody')}
          </p>
          <button type="button" onClick={onBackToMaps} className="btn btn-primary mt-4 px-3 py-1.5">
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            {t('savedMaps.emptyAction')}
          </button>
        </div>
      </div>
    </section>
  );
}
