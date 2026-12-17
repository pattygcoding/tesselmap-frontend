import { DATA_CREDITS } from '@/lib/dataCredits';
import { t } from '@/i18n';

const LINK_CLASS =
  'inline-flex min-h-6 items-center text-mean-300 underline underline-offset-2 hover:text-mean-200';

interface DataCreditLinksProps {
  className?: string;
}

/**
 * Boundary-data credits with the upstream links CC BY 4.0 asks for. Rendered in `AppFooter` on
 * every gallery and editor page and in the landing footer; the export credit line is built from
 * the same registry (`src/lib/dataCredits.ts`).
 */
export function DataCreditLinks({ className }: DataCreditLinksProps) {
  return (
    <span className={className}>
      <span>{t('credits.mapData')}</span>
      {DATA_CREDITS.map((credit) => (
        <span key={credit.id}>
          <span aria-hidden="true">{' · '}</span>
          <a href={credit.url} target="_blank" rel="noreferrer noopener" className={LINK_CLASS}>
            {t(credit.labelKey)}
          </a>
          {t('credits.licenseSuffix', { license: t(credit.licenseKey) })}
        </span>
      ))}
    </span>
  );
}
