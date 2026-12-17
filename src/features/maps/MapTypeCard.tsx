import { useState, type ReactNode } from 'react';
import { ArrowRight, Globe2 } from 'lucide-react';
import type { BaseMapId } from '@/lib/contract/mapContract';
import { t } from '@/i18n';

/**
 * Gallery preview for a base map. Static JPEGs live in public/previews and are captured from
 * the live projection, so gallery cards never fetch topology or mount the geometry pipeline.
 */
export function MapPreview({
  baseMap,
  ariaLabel,
  variant = 'card',
}: {
  baseMap: BaseMapId;
  ariaLabel: string;
  /** `thumbnail` renders a compact list-row preview instead of the full-width card banner. */
  variant?: 'card' | 'thumbnail';
}) {
  const [failed, setFailed] = useState(false);
  const thumbnail = variant === 'thumbnail';

  return (
    <div
      className={
        thumbnail
          ? 'relative aspect-[15/8] w-24 shrink-0 overflow-hidden border border-ink-700 bg-[#07130D] sm:w-36 md:w-44 lg:w-48'
          : 'relative border-b border-ink-700 bg-[#07130D]'
      }
      data-preview-base-map={baseMap}
    >
      {failed ? (
        <div
          role="img"
          aria-label={ariaLabel}
          className={`flex w-full items-center justify-center ${thumbnail ? 'h-full' : 'h-44'}`}
        >
          <Globe2 className="h-8 w-8 text-ink-600" aria-hidden="true" />
        </div>
      ) : (
        <img
          src={`${import.meta.env.BASE_URL}previews/${baseMap}.jpg`}
          alt={ariaLabel}
          width={720}
          height={384}
          loading="lazy"
          decoding="async"
          draggable={false}
          className={`w-full object-contain select-none ${thumbnail ? 'h-full' : 'h-44'}`}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

interface MapTypeCardProps {
  preview: ReactNode;
  name: string;
  description: string;
  actionLabel: string;
  onOpen: () => void;
  /** ISO 3166-1 alpha-2 code for single-country maps; omitted for regional/global maps. */
  flagCode?: string;
  /** Cards are h2 on flat sub-galleries and h3 under the gallery's continent sections. */
  headingLevel?: 2 | 3;
}

/**
 * Map identity badge. Country maps show their flag from the flag-icons set used on PG-Website;
 * regional and world maps show a globe. Decorative: the heading names the map, and a failed flag
 * request falls back to the globe.
 */
function MapFlagBadge({ flagCode }: { flagCode?: string }) {
  const [flagFailed, setFlagFailed] = useState(false);
  const code = flagCode?.toLowerCase();
  const frameClass =
    'inline-flex h-6 w-8 shrink-0 items-center justify-center overflow-hidden border border-ink-700 bg-ink-950';

  if (code && !flagFailed) {
    return (
      <span className={frameClass} data-map-flag={code} aria-hidden="true">
        <img
          src={`https://cdn.jsdelivr.net/gh/lipis/flag-icons/flags/4x3/${code}.svg`}
          alt=""
          width={32}
          height={24}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover"
          onError={() => setFlagFailed(true)}
        />
      </span>
    );
  }

  return (
    <span className={frameClass} data-map-flag={code ?? 'globe'} aria-hidden="true">
      <Globe2 className="h-3.5 w-3.5 text-mean-300" aria-hidden="true" />
    </span>
  );
}

export function MapTypeCard({
  preview,
  name,
  description,
  actionLabel,
  onOpen,
  flagCode,
  headingLevel = 2,
}: MapTypeCardProps) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <article className="group relative flex flex-col overflow-hidden border border-ink-700 bg-ink-900 transition-colors hover:border-ink-600 has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-mean-400">
      {preview}
      <div className="flex flex-1 flex-col gap-2.5 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <Heading className="truncate text-sm font-bold tracking-[-0.01em] text-paper">{name}</Heading>
          </div>
          <MapFlagBadge flagCode={flagCode} />
        </div>
        <p className="text-xs leading-relaxed text-warm-400">{description}</p>
        <div className="mt-auto flex items-center gap-2">
          <span className="chip chip-accent shrink-0">{t('maps.available')}</span>
        </div>
        <span
          aria-hidden="true"
          className="btn btn-outline pointer-events-none w-full justify-between px-2.5 py-2 text-[11px] tracking-[0.08em] uppercase group-hover:border-mean-500/70 group-hover:bg-mean-500/10 group-hover:text-mean-200"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </span>
        <button
          type="button"
          onClick={onOpen}
          aria-label={actionLabel}
          className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-none"
        />
      </div>
    </article>
  );
}

/**
 * Compact list row for the map gallery: thumbnail preview, flag badge, name, description, and
 * action. The whole row is an overlay button so the list stays a single tab stop per map.
 */
export function MapTypeListItem({
  preview,
  name,
  description,
  actionLabel,
  onOpen,
  flagCode,
  headingLevel = 3,
}: MapTypeCardProps) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <li className="group relative has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-mean-400">
      <div className="flex items-center gap-3 p-3 transition-colors group-hover:bg-ink-850 sm:gap-4">
        {preview}
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <MapFlagBadge flagCode={flagCode} />
            <Heading className="min-w-0 truncate text-sm font-bold tracking-[-0.01em] text-paper">
              {name}
            </Heading>
            <span className="chip chip-accent hidden shrink-0 sm:inline-flex">
              {t('maps.available')}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-warm-400">{description}</p>
          <span
            aria-hidden="true"
            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.08em] text-mean-200 uppercase group-hover:text-mean-100"
          >
            {actionLabel}
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={onOpen}
        aria-label={actionLabel}
        className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-none"
      />
    </li>
  );
}
