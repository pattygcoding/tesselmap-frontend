import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Globe2, Menu, X } from 'lucide-react';
import { t, type MessageKey } from '../../i18n';
import type { AppRoute } from '../../lib/routes';
import { AuthControl } from '../auth/AuthControl';

export type LandingSectionId = 'top' | 'features' | 'maps' | 'pricing' | 'faq';

interface LandingHeaderProps {
  onNavigate: (route: AppRoute) => void;
  onScrollTo: (section: LandingSectionId) => void;
}

const NAV_ITEMS: ReadonlyArray<{ id: LandingSectionId; labelKey: MessageKey }> = [
  { id: 'features', labelKey: 'landing.nav.features' },
  { id: 'maps', labelKey: 'landing.nav.maps' },
  { id: 'pricing', labelKey: 'landing.nav.pricing' },
  { id: 'faq', labelKey: 'landing.nav.faq' },
];

/** Sticky landing navigation. Section links scroll in place so the hash route stays `#/`. */
export function LandingHeader({ onNavigate, onScrollTo }: LandingHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMobileOpen(false);
      menuButtonRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const go = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  const scroll = (section: LandingSectionId) => {
    setMobileOpen(false);
    // Wait for the mobile panel to leave the layout before measuring the scroll target.
    window.requestAnimationFrame(() => onScrollTo(section));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink-700 bg-ink-950">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => scroll('top')}
          className="inline-flex shrink-0 items-center gap-2.5"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center bg-mean-500 text-white">
            <Globe2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-bold tracking-tight text-paper">{t('app.name')}</span>
          <span className="chip chip-accent hidden sm:inline-flex">{t('app.betaBadge')}</span>
        </button>

        <nav aria-label={t('landing.nav.primaryAria')} className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scroll(item.id)}
              className="px-2.5 py-1.5 text-sm font-medium text-warm-400 transition-colors hover:text-paper"
            >
              {t(item.labelKey)}
            </button>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <div className="hidden items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => go('maps')}
              className="btn btn-outline shrink-0 px-3 py-2 whitespace-nowrap"
            >
              {t('landing.nav.openGallery')}
            </button>
            <button
              type="button"
              onClick={() => go('world-editor')}
              className="btn btn-primary shrink-0 px-3 py-2 whitespace-nowrap"
            >
              {t('landing.nav.start')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <AuthControl />
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          aria-label={mobileOpen ? t('landing.nav.menuClose') : t('landing.nav.menuOpen')}
          aria-expanded={mobileOpen}
          aria-controls="landing-mobile-menu"
          onClick={() => setMobileOpen((open) => !open)}
          className="btn btn-outline h-9 w-9 shrink-0 p-0 lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Menu className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <div
        id="landing-mobile-menu"
        hidden={!mobileOpen}
        className="border-t border-ink-800 px-4 pt-2 pb-4 lg:hidden"
      >
        <nav aria-label={t('landing.nav.mobileAria')}>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scroll(item.id)}
              className="block w-full border-b border-ink-800 py-3 text-start text-sm font-medium text-paper-muted"
            >
              {t(item.labelKey)}
            </button>
          ))}
        </nav>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => go('maps')} className="btn btn-outline py-2">
            {t('landing.nav.openGallery')}
          </button>
          <button type="button" onClick={() => go('world-editor')} className="btn btn-primary py-2">
            {t('landing.nav.start')}
          </button>
        </div>
      </div>
    </header>
  );
}
