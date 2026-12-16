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

const DEFAULT_BUTTON_CLASS = 'btn btn-outline h-8 px-2.5 py-0 font-medium';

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
        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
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
