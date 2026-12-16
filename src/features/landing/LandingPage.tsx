import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Github,
  Globe2,
  Info,
  Map as MapIcon,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { t, type MessageKey } from '../../i18n';
import { GALLERY_SECTIONS } from '../../lib/gallerySections';
import { COUNTY_MAPS, TERRITORY_MAPS } from '../../geo/usCounties';
import type { BaseMapId } from '../../lib/contract/mapContract';
import type { AppRoute } from '../../lib/routes';
import { APP_VERSION } from '../../lib/version';
import { MapPreview, MapTypeCard } from '../maps/MapTypeCard';
import { useAiGenerationStore } from '../ai/useAiGenerationStore';
import { LandingHeader, type LandingSectionId } from './LandingHeader';
import { LandingSectionHeading } from './LandingSectionHeading';
import { LandingBento } from './LandingBento';
import { LandingWipDialog } from './LandingWipDialog';
import { openPromptInEditor } from './landingActions';

const GALLERY_MAP_COUNT = GALLERY_SECTIONS.reduce(
  (total, section) => total + section.cards.length,
  0,
);

const EXAMPLE_KEYS: readonly MessageKey[] = [
  'ai.form.examples.drivingSide',
  'ai.form.examples.writingScripts',
  'ai.form.examples.healthcare',
];

const SAMPLE_LEGEND: ReadonlyArray<{ labelKey: MessageKey; color: string }> = [
  { labelKey: 'landing.hero.previewLegendLeft', color: '#2fa96d' },
  { labelKey: 'landing.hero.previewLegendRight', color: '#d1a33a' },
  { labelKey: 'landing.hero.previewLegendMixed', color: '#8a8880' },
];

const STEPS: ReadonlyArray<{ titleKey: MessageKey; descriptionKey: MessageKey }> = [
  { titleKey: 'landing.steps.s1Title', descriptionKey: 'landing.steps.s1Desc' },
  { titleKey: 'landing.steps.s2Title', descriptionKey: 'landing.steps.s2Desc' },
  { titleKey: 'landing.steps.s3Title', descriptionKey: 'landing.steps.s3Desc' },
  { titleKey: 'landing.steps.s4Title', descriptionKey: 'landing.steps.s4Desc' },
];

interface FeaturedMap {
  id: string;
  baseMap: BaseMapId;
  flagCode?: string;
  nameKey: MessageKey;
  descriptionKey: MessageKey;
  actionKey: MessageKey;
  previewAriaKey: MessageKey;
  route: AppRoute;
}

const FEATURED_MAPS: readonly FeaturedMap[] = [
  {
    id: 'world',
    baseMap: 'world',
    nameKey: 'maps.worldName',
    descriptionKey: 'maps.worldDescription',
    actionKey: 'maps.openWorld',
    previewAriaKey: 'maps.previewAria',
    route: 'world-editor',
  },
  {
    id: 'us_states',
    baseMap: 'us_states',
    flagCode: 'us',
    nameKey: 'maps.usName',
    descriptionKey: 'maps.usDescription',
    actionKey: 'maps.openUsStates',
    previewAriaKey: 'maps.previewUsAria',
    route: 'us-states-editor',
  },
  {
    id: 'europe',
    baseMap: 'europe',
    nameKey: 'maps.europeName',
    descriptionKey: 'maps.europeDescription',
    actionKey: 'maps.openEurope',
    previewAriaKey: 'maps.previewEuropeAria',
    route: 'europe-editor',
  },
  {
    id: 'japan',
    baseMap: 'japan',
    flagCode: 'jp',
    nameKey: 'maps.japanName',
    descriptionKey: 'maps.japanDescription',
    actionKey: 'maps.openJapan',
    previewAriaKey: 'maps.previewJapanAria',
    route: 'japan-editor',
  },
  {
    id: 'brazil',
    baseMap: 'brazil',
    flagCode: 'br',
    nameKey: 'maps.brazilName',
    descriptionKey: 'maps.brazilDescription',
    actionKey: 'maps.openBrazil',
    previewAriaKey: 'maps.previewBrazilAria',
    route: 'brazil-editor',
  },
  {
    id: 'us_counties',
    baseMap: 'us_counties_ca',
    flagCode: 'us',
    nameKey: 'maps.countiesName',
    descriptionKey: 'maps.countiesDescription',
    actionKey: 'maps.openCounties',
    previewAriaKey: 'maps.previewCountiesAria',
    route: 'counties-gallery',
  },
];

const EDITOR_FEATURES: readonly MessageKey[] = [
  'landing.pricing.editorF1',
  'landing.pricing.editorF2',
  'landing.pricing.editorF3',
  'landing.pricing.editorF4',
  'landing.pricing.editorF5',
];

const AI_FEATURES: readonly MessageKey[] = [
  'landing.pricing.aiF1',
  'landing.pricing.aiF2',
  'landing.pricing.aiF3',
  'landing.pricing.aiF4',
  'landing.pricing.aiF5',
];

const FAQ_ITEMS: ReadonlyArray<{ questionKey: MessageKey; answerKey: MessageKey }> = [
  { questionKey: 'landing.faq.q1', answerKey: 'landing.faq.a1' },
  { questionKey: 'landing.faq.q2', answerKey: 'landing.faq.a2' },
  { questionKey: 'landing.faq.q3', answerKey: 'landing.faq.a3' },
  { questionKey: 'landing.faq.q4', answerKey: 'landing.faq.a4' },
];

const FOOTER_MAPS: ReadonlyArray<{ labelKey: MessageKey; route: AppRoute }> = [
  { labelKey: 'landing.footer.allMaps', route: 'maps' },
  { labelKey: 'landing.footer.world', route: 'world-editor' },
  { labelKey: 'landing.footer.usStates', route: 'us-states-editor' },
  { labelKey: 'landing.footer.europe', route: 'europe-editor' },
  { labelKey: 'landing.footer.counties', route: 'counties-gallery' },
  { labelKey: 'landing.footer.territories', route: 'territories-gallery' },
];

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const [wipOpen, setWipOpen] = useState(true);
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [topic, setTopic] = useState(() => {
    const stored = useAiGenerationStore.getState().prompt;
    // Keep a prompt the visitor already wrote; otherwise start with a short, readable default.
    return !stored || stored === t('ai.form.examples.alcohol')
      ? t('landing.hero.promptDefault')
      : stored;
  });
  const heroCtaRef = useRef<HTMLButtonElement | null>(null);
  const currentYear = new Date().getFullYear();
  const canSubmit = topic.trim().length >= 3;

  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]');
    const previousTitle = document.title;
    const previousDescription = meta?.getAttribute('content') ?? '';
    document.title = t('landing.meta.title');
    meta?.setAttribute('content', t('landing.meta.description'));
    return () => {
      document.title = previousTitle;
      meta?.setAttribute('content', previousDescription);
    };
  }, []);

  // The landing page scrolls; the app screens under it do not. Reset on the way out.
  useEffect(
    () => () => {
      window.scrollTo(0, 0);
    },
    [],
  );

  const closeWip = () => {
    setWipOpen(false);
    window.requestAnimationFrame(() => {
      heroCtaRef.current?.focus({ preventScroll: true });
    });
  };

  const openGalleryFromWip = () => {
    setWipOpen(false);
    onNavigate('maps');
  };

  const handlePromptSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    openPromptInEditor(topic, onNavigate);
  };

  // The hero CTA starts on the world map and carries the typed prompt when it is valid.
  const startWorldMap = () => {
    if (!openPromptInEditor(topic, onNavigate)) onNavigate('world-editor');
  };

  const scrollToSection = (section: LandingSectionId) => {
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    if (section === 'top') {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    document.getElementById(section)?.scrollIntoView({ behavior, block: 'start' });
    const heading = document.getElementById(`${section}-heading`);
    heading?.focus({ preventScroll: true });
  };

  return (
    <div className="min-h-dvh bg-ink-950 text-paper-dim">
      <aside
        aria-label={t('landing.topbar.aria')}
        className="border-b border-ink-800 bg-ink-900"
      >
        <div className="mx-auto flex h-9 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <p className="micro-label truncate">{t('landing.topbar.tagline')}</p>
          <button
            type="button"
            onClick={() => onNavigate('maps')}
            className="inline-flex shrink-0 items-center gap-1 py-1 text-xs font-semibold text-mean-300 transition-colors hover:text-mean-200"
          >
            {t('landing.topbar.link')}
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </aside>

      <LandingHeader onNavigate={onNavigate} onScrollTo={scrollToSection} />

      <main>
        <section className="border-b border-ink-800">
          <div className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-20">
            <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
              <div className="landing-rise">
                <p className="eyebrow inline-flex border border-mean-500/40 bg-mean-500/10 px-2.5 py-1">
                  {t('landing.hero.eyebrow')}
                </p>
                <h1 className="mt-5 text-4xl leading-[1.05] font-extrabold tracking-tighter text-paper sm:text-5xl xl:text-6xl">
                  {t('landing.hero.title')}{' '}
                  <span className="text-mean-300">{t('landing.hero.titleHighlight')}</span>
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-paper-muted sm:text-lg">
                  {t('landing.hero.subtitle')}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    ref={heroCtaRef}
                    type="button"
                    onClick={startWorldMap}
                    className="btn btn-primary px-4 py-2.5 text-sm"
                  >
                    {t('landing.hero.primaryCta')}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('maps')}
                    className="btn btn-outline px-4 py-2.5 text-sm"
                  >
                    {t('landing.hero.secondaryCta')}
                  </button>
                </div>
                <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-ink-800 pt-4 text-xs text-warm-400">
                  {[
                    t('landing.hero.badgeNoAccount'),
                    t('landing.hero.badgeExports'),
                    t('landing.hero.badgeMaps', { count: GALLERY_MAP_COUNT }),
                  ].map((badge) => (
                    <li key={badge} className="inline-flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-mean-300" aria-hidden="true" />
                      {badge}
                    </li>
                  ))}
                </ul>
              </div>


              <div className="landing-rise space-y-4" style={{ animationDelay: '90ms' }}>
                <form
                  onSubmit={handlePromptSubmit}
                  className="border border-ink-700 bg-ink-900 p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="landing-topic" className="micro-label">
                      {t('landing.hero.promptLabel')}
                    </label>
                    <span className="chip chip-accent">{t('landing.hero.promptBadge')}</span>
                  </div>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="landing-topic"
                      value={topic}
                      onChange={(event) => setTopic(event.target.value)}
                      placeholder={t('landing.hero.promptPlaceholder')}
                      aria-describedby="landing-topic-hint"
                      autoComplete="off"
                      className="field min-w-0 flex-1 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={!canSubmit}
                      className="btn btn-outline shrink-0 px-3 py-2"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-mean-300" aria-hidden="true" />
                      {t('landing.hero.promptSubmit')}
                    </button>
                  </div>
                  <p id="landing-topic-hint" className="mt-2 text-xs leading-relaxed text-warm-400">
                    {t('landing.hero.promptHint')}
                  </p>
                  <div className="mt-3 border-t border-ink-800 pt-3">
                    <p className="micro-label">{t('landing.hero.examplesLabel')}</p>
                    <ul className="mt-2 space-y-1">
                      {EXAMPLE_KEYS.map((key) => (
                        <li key={key}>
                          <button
                            type="button"
                            onClick={() => setTopic(t(key))}
                            className="flex w-full items-start gap-2 border border-ink-700 bg-ink-950 px-2.5 py-1.5 text-start text-xs leading-relaxed text-warm-400 transition-colors hover:border-mean-500/60 hover:text-mean-200"
                          >
                            <Sparkles className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="min-w-0">{t(key)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </form>

                <figure className="border border-ink-700 bg-ink-900">
                  <div className="flex items-center justify-between gap-3 border-b border-ink-700 px-3 py-2">
                    <span className="micro-label flex items-center gap-1.5">
                      <MapIcon className="h-3 w-3 text-mean-300" aria-hidden="true" />
                      {t('landing.hero.previewLabel')}
                    </span>
                    <span className="chip chip-accent">{t('landing.hero.previewStatus')}</span>
                  </div>
                  <div className="bg-[#07130D]">
                    {heroImageFailed ? (
                      <div
                        role="img"
                        aria-label={t('landing.hero.previewAlt')}
                        className="flex h-48 w-full items-center justify-center"
                      >
                        <Globe2 className="h-8 w-8 text-ink-600" aria-hidden="true" />
                      </div>
                    ) : (
                      <img
                        src={`${import.meta.env.BASE_URL}previews/world.jpg`}
                        alt={t('landing.hero.previewAlt')}
                        width={720}
                        height={384}
                        draggable={false}
                        className="h-auto w-full select-none"
                        onError={() => setHeroImageFailed(true)}
                      />
                    )}
                  </div>
                  <div className="border-t border-ink-700 px-3 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="micro-label">
                        {t('landing.hero.previewLegendHeading')}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {SAMPLE_LEGEND.map((item) => (
                          <span
                            key={item.labelKey}
                            className="inline-flex items-center gap-1.5 text-xs text-warm-400"
                          >
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5"
                              style={{ backgroundColor: item.color }}
                            />
                            {t(item.labelKey)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <figcaption className="border-t border-ink-800 px-3 py-2 text-xs leading-relaxed text-warm-400">
                    {t('landing.hero.previewCaption')}
                  </figcaption>
                </figure>
              </div>
            </div>


            <div
              className="landing-rise mt-14 border-t border-ink-800 pt-8 sm:mt-20"
              style={{ animationDelay: '160ms' }}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow">{t('landing.steps.eyebrow')}</p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight text-paper sm:text-3xl">
                    {t('landing.steps.title')}
                  </h2>
                </div>
                <p className="max-w-sm text-sm leading-relaxed text-warm-400">
                  {t('landing.steps.description')}
                </p>
              </div>
              <ol className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((step, index) => (
                  <li
                    key={step.titleKey}
                    className="border-t border-ink-800 py-4 sm:px-4 sm:first:ps-0 lg:border-s lg:py-5 lg:first:border-s-0"
                  >
                    <span className="font-mono text-xs font-bold text-mean-300 tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="mt-1 text-sm font-semibold text-paper">{t(step.titleKey)}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-warm-400">
                      {t(step.descriptionKey)}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="features" className="scroll-mt-24 border-t border-ink-800 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <LandingSectionHeading
              headingId="features-heading"
              tag={t('landing.bento.tag')}
              title={t('landing.bento.title')}
              description={t('landing.bento.description')}
            />
            <LandingBento onNavigate={onNavigate} />
          </div>
        </section>


        <section id="maps" className="scroll-mt-24 border-t border-ink-800 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <LandingSectionHeading
              headingId="maps-heading"
              tag={t('landing.maps.tag')}
              title={t('landing.maps.title', { count: GALLERY_MAP_COUNT })}
              description={t('landing.maps.description')}
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('maps')}
                  className="btn btn-outline px-3 py-2"
                >
                  {t('landing.maps.browseAll')}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              }
            />
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURED_MAPS.map((map) => (
                <MapTypeCard
                  key={map.id}
                  headingLevel={3}
                  preview={
                    <MapPreview baseMap={map.baseMap} ariaLabel={t(map.previewAriaKey)} />
                  }
                  name={t(map.nameKey)}
                  flagCode={map.flagCode}
                  description={t(map.descriptionKey)}
                  actionLabel={t(map.actionKey)}
                  onOpen={() => onNavigate(map.route)}
                />
              ))}
            </div>
            <div className="mt-4 grid border border-ink-800 bg-ink-900 sm:grid-cols-3">
              {[
                { value: GALLERY_MAP_COUNT, labelKey: 'landing.maps.statGallery' as const },
                { value: COUNTY_MAPS.length, labelKey: 'landing.maps.statCounties' as const },
                { value: TERRITORY_MAPS.length, labelKey: 'landing.maps.statTerritories' as const },
              ].map((stat, index) => (
                <div
                  key={stat.labelKey}
                  className={`flex items-baseline gap-3 p-4 ${
                    index > 0 ? 'border-t border-ink-800 sm:border-t-0 sm:border-s' : ''
                  }`}
                >
                  <span className="font-mono text-2xl font-bold text-mean-300 tabular-nums">
                    {stat.value}
                  </span>
                  <span className="text-xs leading-relaxed text-warm-400">
                    {t(stat.labelKey)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>


        <section id="pricing" className="scroll-mt-24 border-t border-ink-800 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <LandingSectionHeading
              headingId="pricing-heading"
              tag={t('landing.pricing.tag')}
              title={t('landing.pricing.title')}
              description={t('landing.pricing.description')}
            />

            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              <article className="flex flex-col bg-ink-900 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-paper">
                      {t('landing.pricing.editorTier')}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-warm-400">
                      {t('landing.pricing.editorDescription')}
                    </p>
                  </div>
                  <span className="chip">{t('landing.pricing.editorBadge')}</span>
                </div>
                <p className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-mono text-3xl font-bold tracking-tight text-paper tabular-nums">
                    {t('landing.pricing.editorPrice')}
                  </span>
                  <span className="text-sm text-warm-400">
                    {t('landing.pricing.editorCadence')}
                  </span>
                </p>
                <ul className="mt-4 space-y-2 text-sm text-paper-muted">
                  {EDITOR_FEATURES.map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-mean-300" aria-hidden="true" />
                      <span>{t(key, { count: GALLERY_MAP_COUNT })}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => onNavigate('maps')}
                  className="btn btn-outline mt-6 w-full justify-between px-3 py-2.5"
                >
                  {t('landing.pricing.editorCta')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>

              <article className="relative flex flex-col bg-ink-900 p-5 sm:p-6">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-mean-500" />
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-paper">
                      {t('landing.pricing.aiTier')}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-warm-400">
                      {t('landing.pricing.aiDescription')}
                    </p>
                  </div>
                  <span className="chip chip-accent">{t('landing.pricing.aiBadge')}</span>
                </div>
                <p className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-mono text-3xl font-bold tracking-tight text-paper tabular-nums">
                    {t('landing.pricing.aiPrice')}
                  </span>
                  <span className="text-sm text-warm-400">{t('landing.pricing.aiCadence')}</span>
                </p>
                <ul className="mt-4 space-y-2 text-sm text-paper-muted">
                  {AI_FEATURES.map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-mean-300" aria-hidden="true" />
                      <span>{t(key)}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => onNavigate('world-editor')}
                  className="btn btn-primary mt-6 w-full justify-between px-3 py-2.5"
                >
                  {t('landing.pricing.aiCta')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>
            </div>

            <p className="mt-4 flex items-start gap-2 border border-ink-800 bg-ink-950 p-3 text-xs leading-relaxed text-warm-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mean-300" aria-hidden="true" />
              <span>{t('landing.pricing.note')}</span>
            </p>
          </div>
        </section>


        <section id="faq" className="scroll-mt-24 border-t border-ink-800 py-16 sm:py-20">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
            <LandingSectionHeading
              headingId="faq-heading"
              tag={t('landing.faq.tag')}
              title={t('landing.faq.title')}
              description={t('landing.faq.description')}
            />
            <div className="border-t border-ink-800">
              {FAQ_ITEMS.map((item) => (
                <details key={item.questionKey} className="group border-b border-ink-800">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-sm font-semibold text-paper">
                    {t(item.questionKey)}
                    <ChevronDown
                      className="landing-faq-chevron h-4 w-4 shrink-0 text-warm-400"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="pb-3 text-sm leading-relaxed text-warm-400">
                    {t(item.answerKey, { count: GALLERY_MAP_COUNT })}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-mean-700 bg-mean-500">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 sm:py-16 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-[0.14em] text-white uppercase">
                {t('landing.cta.tag')}
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {t('landing.cta.title')}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-white">
                {t('landing.cta.description')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('maps')}
                className="btn bg-ink-950 px-4 py-2.5 text-sm text-paper hover:bg-ink-900"
              >
                {t('landing.cta.primary')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('world-editor')}
                className="btn border-white/70 px-4 py-2.5 text-sm text-white hover:bg-white/10"
              >
                {t('landing.cta.secondary')}
              </button>
            </div>
          </div>
        </section>


      </main>

      <footer className="border-t border-ink-800 bg-ink-950">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center bg-mean-500 text-white">
                  <Globe2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold tracking-tight text-paper">{t('app.name')}</span>
              </div>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-warm-400">
                {t('landing.footer.tagline')}
              </p>
              <p className="mt-4 text-xs leading-relaxed text-warm-400">
                {t('landing.footer.sources')}
              </p>
            </div>

            <div>
              <h2 className="micro-label">{t('landing.footer.mapsHeading')}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {FOOTER_MAPS.map((link) => (
                  <li key={link.labelKey}>
                    <button
                      type="button"
                      onClick={() => onNavigate(link.route)}
                      className="py-1 text-start text-warm-400 transition-colors hover:text-paper"
                    >
                      {t(link.labelKey)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="micro-label">{t('landing.footer.projectHeading')}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <a
                    href="https://github.com/pattygcoding/tesselmapper-frontend"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 py-1 text-warm-400 transition-colors hover:text-paper"
                  >
                    <Github className="h-4 w-4" aria-hidden="true" />
                    {t('landing.footer.github')}
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/pattygcoding/tesselmapper-frontend/issues"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block py-1 text-warm-400 transition-colors hover:text-paper"
                  >
                    {t('landing.footer.issues')}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('top')}
                    className="py-1 text-start text-warm-400 transition-colors hover:text-paper"
                  >
                    {t('landing.footer.backToTop')}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-ink-800 pt-4">
            <span className="text-xs text-warm-400">
              {t('landing.footer.copyright', { year: currentYear })}
            </span>
            <span className="font-mono text-xs text-warm-400 tabular-nums">
              {t('landing.footer.version', { version: APP_VERSION })}
            </span>
          </div>
        </div>
      </footer>

      <LandingWipDialog open={wipOpen} onClose={closeWip} onOpenGallery={openGalleryFromWip} />
    </div>
  );
}

