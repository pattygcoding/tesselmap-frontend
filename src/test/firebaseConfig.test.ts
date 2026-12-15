import { describe, expect, it } from 'vitest';
import { FIREBASE_WEB_ENV_KEYS, resolveFirebaseWebConfig } from '../lib/firebaseConfig';

const COMPLETE_ENV = {
  VITE_FIREBASE_API_KEY: 'AIza-test',
  VITE_FIREBASE_AUTH_DOMAIN: 'tesselmapper-dev.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'tesselmapper-dev',
  VITE_FIREBASE_APP_ID: '1:123:web:abc',
};

describe('Firebase web configuration', () => {
  it('resolves complete values and trims whitespace', () => {
    const resolved = resolveFirebaseWebConfig({
      ...COMPLETE_ENV,
      VITE_FIREBASE_API_KEY: '  AIza-test  ',
      VITE_FIREBASE_PROJECT_ID: ' tesselmapper-dev ',
    });
    expect(resolved).toEqual({
      status: 'configured',
      config: {
        apiKey: 'AIza-test',
        authDomain: 'tesselmapper-dev.firebaseapp.com',
        projectId: 'tesselmapper-dev',
        appId: '1:123:web:abc',
      },
    });
  });

  it('lists every missing key in the documented order', () => {
    const resolved = resolveFirebaseWebConfig({ VITE_FIREBASE_API_KEY: 'key' });
    expect(resolved).toEqual({
      status: 'unconfigured',
      missingKeys: [
        'VITE_FIREBASE_AUTH_DOMAIN',
        'VITE_FIREBASE_PROJECT_ID',
        'VITE_FIREBASE_APP_ID',
      ],
    });
    expect(FIREBASE_WEB_ENV_KEYS).toEqual([
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_AUTH_DOMAIN',
      'VITE_FIREBASE_PROJECT_ID',
      'VITE_FIREBASE_APP_ID',
    ]);
  });

  it('does not treat whitespace-only or non-string values as configured', () => {
    const resolved = resolveFirebaseWebConfig({
      ...COMPLETE_ENV,
      VITE_FIREBASE_APP_ID: '   ',
      VITE_FIREBASE_PROJECT_ID: 42,
    });
    expect(resolved).toEqual({
      status: 'unconfigured',
      missingKeys: ['VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'],
    });
  });
});
