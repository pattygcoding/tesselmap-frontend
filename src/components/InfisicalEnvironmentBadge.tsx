import { t } from '../i18n';
import { infisicalEnvironmentView } from '../lib/infisicalEnvironment';

/**
 * Footer environment marker: "B" when the build used the dev Infisical values (localhost dev
 * server), "A" when it used the prod values (published build), "?" when the marker is missing.
 * The hover title and the screen-reader text spell out what the letter means.
 */
export function InfisicalEnvironmentBadge() {
  const view = infisicalEnvironmentView(import.meta.env.VITE_INFISICAL_ENVIRONMENT);
  const description = t(view.descriptionKey);

  return (
    <span
      data-infisical-environment={view.environment}
      title={description}
      className={`inline-flex h-4 min-w-4 shrink-0 items-center justify-center border px-1 font-mono text-[10px] leading-none font-bold ${view.toneClass}`}
    >
      <span aria-hidden="true">{t(view.labelKey)}</span>
      <span className="sr-only">{description}</span>
    </span>
  );
}
