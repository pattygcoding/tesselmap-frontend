import { useRef, type ChangeEvent } from 'react';
import { Upload } from 'lucide-react';
import type { BaseMapId, CanonicalMapDocument } from '../lib/contract/mapContract';
import {
  MapFileError,
  MAX_MAP_FILE_BYTES,
  parseMapFileJson,
} from '../lib/mapFile';
import { t } from '../i18n';

interface MapImportButtonProps {
  onImported: (doc: CanonicalMapDocument) => void;
  onError: (message: string) => void;
  expectedBaseMap?: BaseMapId;
  disabled?: boolean;
  label?: string;
  className?: string;
}

const DEFAULT_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 disabled:cursor-not-allowed disabled:opacity-40';

export function MapImportButton({
  onImported,
  onError,
  expectedBaseMap,
  disabled = false,
  label = t('maps.import.import'),
  className = DEFAULT_BUTTON_CLASS,
}: MapImportButtonProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const onFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > MAX_MAP_FILE_BYTES) {
      const limit = `${Math.floor(MAX_MAP_FILE_BYTES / 1_000_000)} MB`;
      onError(t('maps.import.errors.tooLarge', { limit }));
      return;
    }

    try {
      const text = await file.text();
      onImported(parseMapFileJson(text, expectedBaseMap));
    } catch (error) {
      onError(
        error instanceof MapFileError
          ? error.message
          : t('maps.import.errors.invalidFile'),
      );
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        title={t('maps.import.importHint')}
        className={className}
      >
        <Upload className="h-3.5 w-3.5" />
        {label}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={onFileChange}
      />
    </>
  );
}
