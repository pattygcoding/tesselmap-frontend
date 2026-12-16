import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { Bookmark, Loader2 } from 'lucide-react';
import type { CanonicalMapDocument } from '../../lib/contract/mapContract';
import { mapDocumentToJson } from '../../lib/mapFile';
import { trapDialogTabKey } from '../../lib/dialogFocus';
import { t } from '../../i18n';
import {
  SAVED_MAP_NAME_MAX_LENGTH,
  fetchSavedMapsQuota,
  saveSavedMap,
  savedMapsErrorMessage,
  type SavedMapSummary,
} from './savedMapsApi';

interface SaveMapDialogProps {
  open: boolean;
  doc: CanonicalMapDocument;
  /** Focus handed back after the dialog closes; the trigger may sit inside a menu that unmounts. */
  returnFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  onSaved: (record: SavedMapSummary) => void;
}

type QuotaState =
  | { status: 'loading' }
  | { status: 'ready'; total: number; limit: number | null }
  | { status: 'error' };

/**
 * Native <dialog> form for naming and saving a snapshot of the current map to the signed-in
 * account. The same name and base map replaces that snapshot; the server enforces the plan's
 * saved-map allowance.
 */
export function SaveMapDialog({
  open,
  doc,
  returnFocusRef,
  onClose,
  onSaved,
}: SaveMapDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [quota, setQuota] = useState<QuotaState>({ status: 'loading' });
  const titleId = useId();
  const descriptionId = useId();
  const nameId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      returnFocusRef.current?.focus();
    }
  }, [open, returnFocusRef]);

  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setName(doc.title.trim());
    setError(null);
    setSaving(false);
  }, [open, doc.title]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setQuota({ status: 'loading' });
    void fetchSavedMapsQuota()
      .then((result) => {
        if (!cancelled) {
          setQuota({ status: 'ready', total: result.total, limit: result.limit });
        }
      })
      .catch(() => {
        if (!cancelled) setQuota({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const submit = async () => {
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('saveMap.errors.nameRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await saveSavedMap({
        name: trimmed,
        baseMap: doc.baseMap,
        json: mapDocumentToJson(doc),
      });
      onSaved(result.record);
    } catch (failure) {
      setError(savedMapsErrorMessage(failure, 'saveMap.errors.unavailable'));
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    if (!saving) onClose();
  };

  const atLimit =
    quota.status === 'ready' && quota.limit !== null && quota.total >= quota.limit;

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onKeyDown={(event) => trapDialogTabKey(event, dialogRef.current)}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md border border-ink-600 bg-ink-900 p-0 text-paper-dim shadow-2xl backdrop:bg-ink-950/80"
    >
      <form
        className="p-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-mean-500/40 bg-mean-500/10 text-mean-300">
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-sm font-bold text-paper">
              {t('saveMap.title')}
            </h2>
            <p id={descriptionId} className="mt-1 text-xs leading-relaxed text-warm-400">
              {t('saveMap.description')}
            </p>
          </div>
        </div>

        <label htmlFor={nameId} className="micro-label mt-4 block">
          {t('saveMap.nameLabel')}
        </label>
        <input
          id={nameId}
          type="text"
          value={name}
          maxLength={SAVED_MAP_NAME_MAX_LENGTH}
          autoComplete="off"
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          placeholder={t('saveMap.namePlaceholder')}
          className="field mt-1"
        />

        <p className="mt-2 text-[11px] leading-relaxed text-warm-400">
          {quota.status === 'loading' && t('saveMap.quotaLoading')}
          {quota.status === 'ready' &&
            (quota.limit === null
              ? t('saveMap.quotaUnlimited', { used: quota.total })
              : t('saveMap.quota', { used: quota.total, limit: quota.limit }))}
          {quota.status === 'error' && t('saveMap.quotaUnknown')}
        </p>
        {atLimit && quota.status === 'ready' && quota.limit !== null && (
          <p className="mt-1 text-[11px] leading-relaxed text-warm-400">
            {t('saveMap.atLimit', { limit: quota.limit })}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-3 border border-red-500/30 bg-red-500/10 px-2.5 py-2 text-[11px] leading-relaxed text-red-200"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="btn btn-outline px-3 py-1.5"
          >
            {t('saveMap.cancelAction')}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary px-3 py-1.5 font-bold"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {saving ? t('saveMap.saving') : t('saveMap.saveAction')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
