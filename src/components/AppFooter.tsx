import { APP_VERSION } from '../lib/version';
import { InfisicalEnvironmentBadge } from './InfisicalEnvironmentBadge';
import { t } from '../i18n';

export function AppFooter() {
  return (
    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-ink-700 bg-ink-950 px-4 py-1.5 text-[10px] text-warm-400">
      <span className="truncate font-semibold tracking-[0.14em] uppercase">{t('app.name')}</span>
      <span className="flex shrink-0 items-center gap-2">
        <InfisicalEnvironmentBadge />
        <span className="font-mono tabular-nums">
          {t('app.versionLabel', { version: APP_VERSION })}
        </span>
      </span>
    </footer>
  );
}
