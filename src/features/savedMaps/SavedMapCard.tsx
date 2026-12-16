import { FolderOpen, Loader2, Trash2 } from 'lucide-react';
import { baseMapLabel } from '@/lib/mapFile';
import { t } from '@/i18n';
import { formatSavedMapDate } from './savedMapsFormat';
import type { SavedMapSummary } from './savedMapsApi';
import { MapPreview } from '@/features/maps/MapTypeCard';

interface SavedMapCardProps {
  record: SavedMapSummary;
  opening: boolean;
  onOpen: () => void;
  onDelete: () => void;
}

/** One saved snapshot: the base map preview identifies the map type, the actions open or delete it. */
export function SavedMapCard({ record, opening, onOpen, onDelete }: SavedMapCardProps) {
  const mapType = baseMapLabel(record.baseMap);

  return (
    <article className="flex flex-col overflow-hidden border border-ink-700 bg-ink-900">
      <MapPreview
        baseMap={record.baseMap}
        ariaLabel={t('savedMaps.previewAria', { mapType, name: record.name })}
      />
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <h3
          className="truncate text-sm font-bold tracking-[-0.01em] text-paper"
          title={record.name}
        >
          {record.name}
        </h3>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="chip">{mapType}</span>
        </div>
        <time
          dateTime={record.savedAt}
          className="text-[11px] leading-relaxed text-warm-400"
        >
          {t('savedMaps.savedOn', { date: formatSavedMapDate(record.savedAt) })}
        </time>
        <div className="mt-auto flex items-center gap-2 pt-1">
          <button
            type="button"
            disabled={opening}
            onClick={onOpen}
            aria-busy={opening}
            aria-label={t('savedMaps.openAria', { name: record.name })}
            className="btn btn-primary h-8 flex-1 px-3 py-0"
          >
            {opening ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {t('savedMaps.openMap')}
          </button>
          <button
            type="button"
            disabled={opening}
            onClick={onDelete}
            aria-label={t('savedMaps.deleteAria', { name: record.name })}
            title={t('savedMaps.deleteAria', { name: record.name })}
            className="btn btn-outline h-8 w-8 shrink-0 p-0 hover:border-red-500/40 hover:text-red-300"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
