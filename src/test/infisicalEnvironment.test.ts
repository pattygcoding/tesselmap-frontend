import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import {
  infisicalEnvironmentView,
  resolveInfisicalEnvironment,
} from '../lib/infisicalEnvironment';

describe('Infisical environment badge', () => {
  it('maps dev and prod markers case-insensitively and marks anything else unknown', () => {
    expect(resolveInfisicalEnvironment('dev')).toBe('dev');
    expect(resolveInfisicalEnvironment('  PROD ')).toBe('prod');
    expect(resolveInfisicalEnvironment('staging')).toBe('unknown');
    expect(resolveInfisicalEnvironment('')).toBe('unknown');
    expect(resolveInfisicalEnvironment(undefined)).toBe('unknown');
    expect(resolveInfisicalEnvironment(42)).toBe('unknown');
  });

  it('labels dev with B, prod with A, and unknown with ? plus descriptions', () => {
    expect(infisicalEnvironmentView('dev')).toMatchObject({
      environment: 'dev',
      labelKey: 'app.environment.devLabel',
      descriptionKey: 'app.environment.devDescription',
    });
    expect(infisicalEnvironmentView('prod')).toMatchObject({
      environment: 'prod',
      labelKey: 'app.environment.prodLabel',
      descriptionKey: 'app.environment.prodDescription',
    });
    expect(infisicalEnvironmentView(null)).toMatchObject({
      environment: 'unknown',
      labelKey: 'app.environment.unknownLabel',
      descriptionKey: 'app.environment.unknownDescription',
    });
    expect(t('app.environment.devLabel')).toBe('B');
    expect(t('app.environment.prodLabel')).toBe('A');
    expect(t('app.environment.unknownLabel')).toBe('?');
    expect(t('app.environment.devDescription')).toBe('Dev Infisical values are in use');
    expect(t('app.environment.prodDescription')).toBe('Prod Infisical values are in use');
  });
});
