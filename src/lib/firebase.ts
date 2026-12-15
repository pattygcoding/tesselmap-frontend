import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirebaseWebConfigResolution } from './firebaseConfig';

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;

/**
 * Returns the shared Firebase Auth instance, or null when this build has no Firebase web
 * configuration. Sign-in UI renders an actionable "not configured" state in that case.
 */
export function getFirebaseAuth(): Auth | null {
  if (firebaseAuth) return firebaseAuth;

  const resolution = getFirebaseWebConfigResolution();
  if (resolution.status !== 'configured') return null;

  if (!firebaseApp) firebaseApp = initializeApp(resolution.config);
  firebaseAuth = getAuth(firebaseApp);
  return firebaseAuth;
}
