import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Search } from 'lucide-react';
import type { AiCountryChecklistItem } from './aiStreamClient';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { t, type MessageKey } from '@/i18n';

type StatusFilter = 'all' | 'done' | 'pending';

const STATUS_FILTERS: { id: StatusFilter; labelKey: MessageKey }[] = [
  { id: 'all', labelKey: 'ai.checklist.filterAll' },
  { id: 'done', labelKey: 'ai.checklist.filterDone' },
  { id: 'pending', labelKey: 'ai.checklist.filterPending' },
];

interface AiCountryChecklistProps {
  items: AiCountryChecklistItem[];
  completed: number;
  total: number;
  isUsStates?: boolean;
  hasUsTerritories?: boolean;
  isEurope?: boolean;
  isCounty?: boolean;
  onSelectCountry?: (iso3: string) => void;
}

export function AiCountryChecklist({
  items,
  completed,
  total,
  isUsStates = false,
  hasUsTerritories = false,
  isEurope = false,
  isCounty = false,
  onSelectCountry,
}: AiCountryChecklistProps) {
  const [filter, setFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const setSelectedRegionId = useMapEditorStore((s) => s.setSelectedRegionId);

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.iso3.toLowerCase().includes(q) ||
        (item.categoryLabel?.toLowerCase().includes(q) ?? false) ||
        (item.note?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, filter, statusFilter]);

  if (items.length === 0) return null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="micro-label">{t('ai.checklist.heading')}</span>
        <span className="border border-ink-700 bg-ink-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-mean-200 tabular-nums">
          {t('common.countOfTotal', { completed, total })}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2 h-3 w-3 -translate-y-1/2 text-warm-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label={t('ai.checklist.filterAria')}
            placeholder={t(
              isCounty
                ? 'ai.checklist.filterPlaceholderCounties'
                : isUsStates
                  ? hasUsTerritories
                    ? 'ai.checklist.filterPlaceholderUsTerritories'
                    : 'ai.checklist.filterPlaceholderUs'
                  : isEurope
                    ? 'ai.checklist.filterPlaceholderEurope'
                    : 'ai.checklist.filterPlaceholder',
            )}
            className="field py-1 pr-2 pl-7 text-[11px]"
          />
        </div>
        <div className="flex border border-ink-700 bg-ink-950 p-0.5 text-[10px]">
          {STATUS_FILTERS.map(({ id, labelKey }) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`inline-flex min-h-6 items-center px-1.5 py-0.5 font-bold tracking-[0.06em] uppercase transition ${
                statusFilter === id
                  ? 'bg-mean-500/15 text-mean-200'
                  : 'text-warm-400 hover:text-paper'
              }`}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      </div>

      <ul
        className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1 font-mono text-[11px]"
        aria-label={t(
          isCounty
            ? 'ai.checklist.listAriaCounties'
            : isUsStates
              ? hasUsTerritories
                ? 'ai.checklist.listAriaUsTerritories'
                : 'ai.checklist.listAriaUs'
              : 'ai.checklist.listAria',
        )}
      >
        {visible.map((item) => (
          <li key={item.iso3}>
            <button
              type="button"
              onClick={() => {
                setSelectedRegionId(item.iso3);
                onSelectCountry?.(item.iso3);
              }}
              className="flex w-full flex-col gap-0.5 border border-ink-700 bg-ink-950 px-2.5 py-1.5 text-left transition hover:border-ink-600 hover:bg-ink-850"
            >
              <div className="flex items-center gap-1.5">
                {item.status === 'done' ? (
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-mean-300" aria-hidden="true" />
                ) : (
                  <Clock className="h-3 w-3 shrink-0 text-warm-400" aria-hidden="true" />
                )}
                <span className="truncate font-sans text-xs font-medium text-paper-dim">
                  {item.name}:
                </span>
                {item.status === 'done' && item.categoryLabel ? (
                  <span className="ml-auto inline-flex max-w-[54%] items-center gap-1.5 border border-ink-700 bg-ink-900 px-2 py-0.5 font-sans text-[10px] font-semibold text-paper-dim">
                    <span
                      className="h-2 w-2 shrink-0"
                      style={{ backgroundColor: item.color ?? '#2FA96D' }}
                    />
                    <span className="truncate">{item.categoryLabel}</span>
                  </span>
                ) : (
                  <span className="ml-auto font-sans text-[10px] text-warm-400 italic">
                    {t('common.waiting')}
                  </span>
                )}
              </div>
              {item.note && (
                <p className="line-clamp-2 pl-4.5 font-sans text-[10px] leading-snug text-warm-400">
                  {item.note}
                </p>
              )}
            </button>
          </li>
        ))}
        {visible.length === 0 && (
          <li className="py-4 text-center font-sans text-xs text-warm-400">
            {t(
              isCounty
                ? 'ai.checklist.emptyCounties'
                : isUsStates
                  ? hasUsTerritories
                    ? 'ai.checklist.emptyUsTerritories'
                    : 'ai.checklist.emptyUs'
                  : 'ai.checklist.empty',
            )}
          </li>
        )}
      </ul>
    </div>
  );
}
