import type { ComponentType, ReactNode } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Download,
  FileCode2,
  FileImage,
  FileJson,
  Layers,
  MousePointerClick,
  Paintbrush,
  Sparkles,
  StickyNote,
  Type,
  Wand2,
} from 'lucide-react';
import { t, type MessageKey } from '@/i18n';
import type { AppRoute } from '@/lib/routes';

const SAMPLE_CATEGORIES: ReadonlyArray<{ labelKey: MessageKey; color: string }> = [
  { labelKey: 'landing.hero.previewLegendLeft', color: '#2fa96d' },
  { labelKey: 'landing.hero.previewLegendRight', color: '#d1a33a' },
  { labelKey: 'landing.hero.previewLegendMixed', color: '#8a8880' },
];

// Decorative fill grid for the hand-painting tile; sample data colors, not UI colors.
const PAINT_TONES = [
  '#004321', '#00592a', '#2a3446', '#006f33', '#3b475c', '#004321',
  '#2fa96d', '#00592a', '#111827', '#63c393', '#00592a', '#2a3446',
  '#00592a', '#3b475c', '#2fa96d', '#004321', '#3b475c', '#00592a',
] as const;

function PromptVisual() {
  return (
    <div className="border border-ink-700 bg-ink-950 p-3">
      <p className="flex items-start gap-1.5 text-xs leading-relaxed text-paper-muted">
        <Wand2 className="mt-0.5 h-3 w-3 shrink-0 text-mean-300" aria-hidden="true" />
        {t('landing.hero.promptDefault')}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {SAMPLE_CATEGORIES.map((category) => (
          <span
            key={category.labelKey}
            className="inline-flex items-center gap-1.5 border border-ink-700 bg-ink-900 px-2 py-1 text-xs text-warm-400"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0"
              style={{ backgroundColor: category.color }}
            />
            {t(category.labelKey)}
          </span>
        ))}
      </div>
    </div>
  );
}

function PaintVisual() {
  return (
    <div className="relative border border-ink-700 bg-[#07130D] p-2">
      <div className="grid grid-cols-6 gap-1">
        {PAINT_TONES.map((tone, index) => (
          <span
            key={`${tone}-${index}`}
            className="h-5"
            style={{ backgroundColor: tone }}
            aria-hidden="true"
          />
        ))}
      </div>
      <span className="absolute end-1 bottom-1 inline-flex h-6 w-6 items-center justify-center border border-ink-600 bg-ink-900 text-mean-300">
        <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </div>
  );
}

function LegendVisual() {
  return (
    <div className="space-y-1.5">
      {SAMPLE_CATEGORIES.map((category) => (
        <div
          key={category.labelKey}
          className="flex items-center gap-2 border border-ink-700 bg-ink-950 px-2.5 py-1.5"
        >
          <span
            aria-hidden="true"
            className="h-3 w-3 shrink-0"
            style={{ backgroundColor: category.color }}
          />
          <span className="text-xs text-paper-muted">{t(category.labelKey)}</span>
          <span className="ms-auto flex items-center gap-1 text-warm-500">
            <ArrowUp className="h-3 w-3" aria-hidden="true" />
            <ArrowDown className="h-3 w-3" aria-hidden="true" />
          </span>
        </div>
      ))}
    </div>
  );
}

function NotesVisual() {
  return (
    <div className="border border-ink-700 bg-ink-950 p-3">
      <p className="micro-label flex items-center gap-1.5">
        <StickyNote className="h-3 w-3 text-mean-300" aria-hidden="true" />
        {t('landing.bento.noteLabel')}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-paper-muted">
        {t('landing.bento.exampleNote')}
      </p>
    </div>
  );
}

function LabelsVisual() {
  return (
    <div className="relative h-24 overflow-hidden border border-ink-700 bg-[#07130D]">
      <span className="absolute start-6 top-6 h-10 w-16 border border-ink-600 bg-ink-800" />
      <span className="absolute start-24 top-9 h-12 w-20 border border-ink-600 bg-ink-700" />
      <span className="absolute start-44 top-5 h-9 w-14 border border-ink-600 bg-ink-800" />
      <span className="micro-label absolute start-3 top-3 border border-ink-600 bg-ink-950 px-1.5 py-0.5 text-paper">
        {t('landing.bento.exampleLabelOne')}
      </span>
      <span className="micro-label absolute start-20 top-16 border border-ink-600 bg-ink-950 px-1.5 py-0.5 text-paper">
        {t('landing.bento.exampleLabelTwo')}
      </span>
      <span className="micro-label absolute start-40 top-3 border border-ink-600 bg-ink-950 px-1.5 py-0.5 text-paper">
        {t('landing.bento.exampleLabelThree')}
      </span>
    </div>
  );
}

function ExportVisual() {
  const formats: ReadonlyArray<{ labelKey: MessageKey; icon: ComponentType<{ className?: string }> }> = [
    { labelKey: 'landing.bento.exportPng', icon: FileImage },
    { labelKey: 'landing.bento.exportJpeg', icon: FileImage },
    { labelKey: 'landing.bento.exportSvg', icon: FileCode2 },
    { labelKey: 'landing.bento.exportJson', icon: FileJson },
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {formats.map(({ labelKey, icon: Icon }) => (
        <div
          key={labelKey}
          className="flex items-center gap-2 border border-ink-700 bg-ink-950 px-3 py-2"
        >
          <Icon className="h-4 w-4 text-mean-300" />
          <span className="text-xs font-semibold text-paper">{t(labelKey)}</span>
          <Download className="ms-auto h-3.5 w-3.5 text-warm-500" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

interface BentoCardProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  cta: string;
  onOpen: () => void;
  visual: ReactNode;
  className?: string;
}

function BentoCard({
  icon: Icon,
  title,
  description,
  cta,
  onOpen,
  visual,
  className = '',
}: BentoCardProps) {
  return (
    <article className={`relative flex flex-col bg-ink-900 ${className}`}>
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-mean-500" />
      <div aria-hidden="true" className="pointer-events-none px-5 pt-5">
        {visual}
      </div>
      <div className="mt-auto p-5 pt-4">
        <span
          aria-hidden="true"
          className="inline-flex h-9 w-9 items-center justify-center border border-ink-600 bg-ink-950 text-mean-300"
        >
          <Icon className="h-4 w-4" />
        </span>
        <h3 className="mt-3 text-base font-bold text-paper">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-warm-400">{description}</p>
        <button
          type="button"
          onClick={onOpen}
          className="mt-4 inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-mean-300 underline underline-offset-4 transition-colors hover:text-mean-200"
        >
          {cta}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

interface LandingBentoProps {
  onNavigate: (route: AppRoute) => void;
}

/** Capability grid: half-width tiles, third-width tiles, and one full-width export tile. */
export function LandingBento({ onNavigate }: LandingBentoProps) {
  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
      <BentoCard
        className="sm:col-span-2 lg:col-span-3"
        icon={Sparkles}
        title={t('landing.bento.t1Title')}
        description={t('landing.bento.t1Desc')}
        cta={t('landing.bento.t1Cta')}
        onOpen={() => onNavigate('world-editor')}
        visual={<PromptVisual />}
      />
      <BentoCard
        className="sm:col-span-2 lg:col-span-3"
        icon={Paintbrush}
        title={t('landing.bento.t2Title')}
        description={t('landing.bento.t2Desc')}
        cta={t('landing.bento.t2Cta')}
        onOpen={() => onNavigate('world-editor')}
        visual={<PaintVisual />}
      />
      <BentoCard
        className="lg:col-span-2"
        icon={Layers}
        title={t('landing.bento.t3Title')}
        description={t('landing.bento.t3Desc')}
        cta={t('landing.bento.t3Cta')}
        onOpen={() => onNavigate('europe-editor')}
        visual={<LegendVisual />}
      />

      <BentoCard
        className="lg:col-span-2"
        icon={StickyNote}
        title={t('landing.bento.t4Title')}
        description={t('landing.bento.t4Desc')}
        cta={t('landing.bento.t4Cta')}
        onOpen={() => onNavigate('world-editor')}
        visual={<NotesVisual />}
      />
      <BentoCard
        className="lg:col-span-2"
        icon={Type}
        title={t('landing.bento.t5Title')}
        description={t('landing.bento.t5Desc')}
        cta={t('landing.bento.t5Cta')}
        onOpen={() => onNavigate('japan-editor')}
        visual={<LabelsVisual />}
      />

      <article className="relative flex flex-col bg-ink-900 sm:col-span-2 lg:col-span-6 lg:flex-row lg:items-center lg:justify-between">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-mean-500" />
        <div className="p-5 pt-6 lg:p-6">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 items-center justify-center border border-ink-600 bg-ink-950 text-mean-300"
          >
            <Download className="h-4 w-4" />
          </span>
          <h3 className="mt-3 text-base font-bold text-paper">{t('landing.bento.t6Title')}</h3>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-warm-400">
            {t('landing.bento.t6Desc')}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('world-editor')}
            className="mt-4 inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-mean-300 underline underline-offset-4 transition-colors hover:text-mean-200"
          >
            {t('landing.bento.t6Cta')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none w-full px-5 pb-5 sm:px-6 lg:w-auto lg:max-w-md lg:p-6"
        >
          <ExportVisual />
        </div>
      </article>
    </div>
  );
}

