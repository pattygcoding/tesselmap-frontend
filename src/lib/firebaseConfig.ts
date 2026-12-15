/**
 * Firebase Web SDK configuration resolution.
 *
 * Every value is a public, build-time VITE_* variable. The resolver is kept free of SDK imports
 * so it can be unit tested without booting Firebase.
 */
export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

export type FirebaseWebConfigResolution =
  | { status: 'configured'; config: FirebaseWebConfig }
  | { status: 'unconfigured'; missingKeys: readonly string[] };

export const FIREBASE_WEB_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

function readEnvValue(env: Record<string, unknown>, key: string): string {
  const value = env[key];
  return typeof value === 'string' ? value.trim() : '';
}

/** Reads the Firebase web values from any env-shaped object (Vite injects them into import.meta.env). */
export function resolveFirebaseWebConfig(
  env: Record<string, unknown>,
): FirebaseWebConfigResolution {
  const apiKey = readEnvValue(env, 'VITE_FIREBASE_API_KEY');
  const authDomain = readEnvValue(env, 'VITE_FIREBASE_AUTH_DOMAIN');
  const projectId = readEnvValue(env, 'VITE_FIREBASE_PROJECT_ID');
  const appId = readEnvValue(env, 'VITE_FIREBASE_APP_ID');
  const missingKeys = FIREBASE_WEB_ENV_KEYS.filter((key) => !readEnvValue(env, key));

  if (!apiKey || !authDomain || !projectId || !appId) {
    return { status: 'unconfigured', missingKeys };
  }
  return { status: 'configured', config: { apiKey, authDomain, projectId, appId } };
}

export function getFirebaseWebConfigResolution(): FirebaseWebConfigResolution {
  return resolveFirebaseWebConfig(import.meta.env as unknown as Record<string, unknown>);
}
