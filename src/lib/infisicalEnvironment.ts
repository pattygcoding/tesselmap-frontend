import type { MessageKey } from '../i18n';

export type InfisicalEnvironment = 'dev' | 'prod' | 'unknown';

export interface InfisicalEnvironmentView {
  environment: InfisicalEnvironment;
  labelKey: MessageKey;
  descriptionKey: MessageKey;
  toneClass: string;
}

/**
 * Footer environment labels mirror Takeoff Engine: "B" marks a build using the dev Infisical
 * values (localhost `npm run dev`), "A" marks the prod values (published site build), and "?"
 * marks a build where the marker is missing or unknown.
 */
const VIEWS = {
  dev: {
    environment: 'dev',
    labelKey: 'app.environment.devLabel',
    descriptionKey: 'app.environment.devDescription',
    toneClass: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
  },
  prod: {
    environment: 'prod',
    labelKey: 'app.environment.prodLabel',
    descriptionKey: 'app.environment.prodDescription',
    toneClass: 'border-mean-500/40 bg-mean-500/10 text-mean-200',
  },
  unknown: {
    environment: 'unknown',
    labelKey: 'app.environment.unknownLabel',
    descriptionKey: 'app.environment.unknownDescription',
    toneClass: 'border-red-500/30 bg-red-500/10 text-red-200',
  },
} satisfies Record<InfisicalEnvironment, InfisicalEnvironmentView>;

/** Normalizes the `VITE_INFISICAL_ENVIRONMENT` marker; anything other than dev/prod is unknown. */
export function resolveInfisicalEnvironment(raw: unknown): InfisicalEnvironment {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return value === 'dev' || value === 'prod' ? value : 'unknown';
}

export function infisicalEnvironmentView(raw: unknown): InfisicalEnvironmentView {
  return VIEWS[resolveInfisicalEnvironment(raw)];
}
