import { APP_VERSION } from '../lib/version';
import { t } from '../i18n';

export function AppFooter() {
  return (
    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-800 bg-slate-950 px-4 py-1.5 text-[10px] text-slate-400">
      <span className="truncate">{t('app.name')}</span>
      <span className="shrink-0 font-mono">{t('app.versionLabel', { version: APP_VERSION })}</span>
    </footer>
  );
}
