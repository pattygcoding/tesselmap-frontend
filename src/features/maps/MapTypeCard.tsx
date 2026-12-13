import { type ReactNode } from 'react';
import { ArrowRight, Globe2 } from 'lucide-react';
import {
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  useWorldGeometry,
} from '../../geo/useWorldGeometry';
import type { BaseMapId, ProjectionId } from '../../lib/contract/mapContract';
import { isCountyBaseMap, isTerritoryBaseMap } from '../../geo/usCounties';
import { NO_SUBDIVISIONS } from '../../lib/subdivisions';
import { t } from '../../i18n';

/** Shared preview and card used by the map gallery and the county gallery subpage. */
export function MapPreview({ baseMap, ariaLabel }: { baseMap: BaseMapId; ariaLabel: string }) {
  const projection: ProjectionId = isTerritoryBaseMap(baseMap)
    ? 'mercator'
    : baseMap === 'us_states' || isCountyBaseMap(baseMap)
      ? 'albersUsa'
      : 'naturalEarth1';
  const { geometry } = useWorldGeometry(projection, NO_SUBDIVISIONS, baseMap);

  return (
    <div className="relative border-b border-slate-800 bg-[#07130D]">
      {geometry ? (
        <svg
          viewBox={`0 0 ${MAP_VIEWBOX_WIDTH} ${MAP_VIEWBOX_HEIGHT}`}
          role="img"
          aria-label={ariaLabel}
          className="h-44 w-full"
        >
          <g fill="#94A3B8" stroke="#0B1220" strokeWidth={0.7} strokeLinejoin="round">
            {geometry.countries.map((country) => (
              <path key={country.iso3} d={country.d} />
            ))}
            {geometry.subdivisions.map((subdivision) => (
              <path key={subdivision.iso3} d={subdivision.d} />
            ))}
          </g>
          {geometry.microstatePins.map((pin) => (
            <circle key={pin.iso3} cx={pin.x} cy={pin.y} r={1.4} fill="#CBD5E1" />
          ))}
        </svg>
      ) : (
        <div className="flex h-44 items-center justify-center">
          <Globe2 className="h-8 w-8 animate-pulse text-slate-700" />
        </div>
      )}
    </div>
  );
}

interface MapTypeCardProps {
  preview: ReactNode;
  name: string;
  meta: string;
  description: string;
  actionLabel: string;
  onOpen: () => void;
  /** Cards are h2 on flat sub-galleries and h3 under the gallery's continent sections. */
  headingLevel?: 2 | 3;
}

export function MapTypeCard({
  preview,
  name,
  meta,
  description,
  actionLabel,
  onOpen,
  headingLevel = 2,
}: MapTypeCardProps) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
      {preview}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Heading className="text-sm font-bold text-white">{name}</Heading>
            <p className="mt-0.5 text-[11px] text-slate-400">{meta}</p>
          </div>
          <span className="shrink-0 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            {t('maps.available')}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">{description}</p>
        <button
          type="button"
          onClick={onOpen}
          className="mt-auto inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
