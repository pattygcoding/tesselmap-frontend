import { create } from 'zustand';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';
import type { MessageKey } from '@/i18n';
import { getFirebaseAuth } from '@/lib/firebase';
import { getFirebaseWebConfigResolution } from '@/lib/firebaseConfig';
import { authApi, type AccountProfile, type RegisterAccountPayload } from './authApi';
import { authErrorToMessageKeyFromUnknown } from './authErrors';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
}

export type AuthNotice =
  | { kind: 'accountCreated'; email: string }
  | { kind: 'passwordResetSent'; email: string }
  | { kind: 'verificationSent'; email: string }
  | { kind: 'passwordUpdated' }
  | { kind: 'accountDeleted' }
  | { kind: 'signedOut' };

export type AuthPendingAction =
  | 'emailSignIn'
  | 'emailSignUp'
  | 'googleSignIn'
  | 'passwordReset'
  | 'verificationEmail'
  | 'passwordUpdate'
  | 'accountDelete'
  | 'signOut'
  | null;

export interface AuthStoreState {
  initialized: boolean;
  available: boolean;
  session: 'signedOut' | 'signedIn';
  user: AuthUser | null;
  /** Server-side plan profile (tier/planId) for the signed-in account; null until synced. */
  profile: AccountProfile | null;
  pendingAction: AuthPendingAction;
  errorKey: MessageKey | null;
  notice: AuthNotice | null;
  initialize: () => void;
  signInWithEmail: (usernameOrEmail: string, password: string) => Promise<void>;
  createAccount: (payload: RegisterAccountPayload) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteAccount: (confirmUsername: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearFeedback: () => void;
}

function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    emailVerified: user.emailVerified,
  };
}

function begin(action: AuthPendingAction): void {
  useAuthStore.setState({ pendingAction: action, errorKey: null, notice: null });
}

function fail(error: unknown): void {
  const { user } = useAuthStore.getState();
  useAuthStore.setState({
    pendingAction: null,
    errorKey: authErrorToMessageKeyFromUnknown(error),
    session: user ? 'signedIn' : 'signedOut',
  });
}

/** Resolves the SDK instance once, turning config failures into an explicit unavailable state. */
function activeAuth(): Auth | null {
  try {
    const auth = getFirebaseAuth();
    if (!auth) {
      useAuthStore.setState({
        initialized: true,
        available: false,
        pendingAction: null,
        errorKey: 'auth.errors.notConfigured',
      });
      return null;
    }
    return auth;
  } catch {
    useAuthStore.setState({
      initialized: true,
      available: false,
      pendingAction: null,
      errorKey: 'auth.errors.configInvalid',
    });
    return null;
  }
}

let authListenerStarted = false;

const profileSyncInFlight = new Map<string, Promise<void>>();

/**
 * Best-effort server profile sync after any sign-in (Google popup, email/password, restored
 * session). The backend creates or updates `users/{uid}` with the verified email as username,
 * keeps the registry entry in step, and grants ADMIN_EMAILS accounts the admin plan category.
 * A failed sync never invalidates the Firebase session.
 */
function syncAccountProfile(user: User): Promise<void> {
  const existing = profileSyncInFlight.get(user.uid);
  if (existing) return existing;
  const task = (async () => {
    try {
      const token = await user.getIdToken();
      const profile = await authApi.syncProfile(token);
      // Only apply the profile if the same account is still signed in.
      if (profile && useAuthStore.getState().user?.uid === user.uid) {
        useAuthStore.setState({ profile });
      }
    } catch {
      // Best-effort: the session stays valid and the next sign-in retries the sync.
    } finally {
      profileSyncInFlight.delete(user.uid);
    }
  })();
  profileSyncInFlight.set(user.uid, task);
  return task;
}

function initialize(): void {
  if (authListenerStarted) return;
  authListenerStarted = true;

  const resolution = getFirebaseWebConfigResolution();
  if (resolution.status !== 'configured') {
    useAuthStore.setState({
      initialized: true,
      available: false,
      session: 'signedOut',
      user: null,
    });
    return;
  }

  const auth = activeAuth();
  if (!auth) return;

  useAuthStore.setState({ initialized: true, available: true });
  onAuthStateChanged(
    auth,
    (user) => {
      useAuthStore.setState({
        initialized: true,
        available: true,
        session: user ? 'signedIn' : 'signedOut',
        user: user ? toAuthUser(user) : null,
        profile: null,
        pendingAction: null,
        errorKey: null,
      });
      // Restored sessions (page reload) also sync the server profile, so Google sign-ins that
      // predate a profile document get the same record as email/password accounts.
      if (user) void syncAccountProfile(user);
    },
    (error) => {
      useAuthStore.setState({
        initialized: true,
        available: true,
        session: 'signedOut',
        user: null,
        profile: null,
        pendingAction: null,
        errorKey: authErrorToMessageKeyFromUnknown(error),
      });
    },
  );
}

async function signInWithEmail(usernameOrEmail: string, password: string): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  begin('emailSignIn');
  try {
    const result = await authApi.login(usernameOrEmail.trim(), password);
    const credential = await signInWithCustomToken(auth, result.customToken);
    useAuthStore.setState({
      session: 'signedIn',
      user: toAuthUser(credential.user),
      profile: null,
      pendingAction: null,
      errorKey: null,
    });
    void syncAccountProfile(credential.user);
  } catch (error) {
    fail(error);
  }
}

async function createAccount(payload: RegisterAccountPayload): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  begin('emailSignUp');
  try {
    await authApi.register(payload);
    useAuthStore.setState({
      pendingAction: null,
      errorKey: null,
      notice: { kind: 'accountCreated', email: payload.email.trim().toLowerCase() },
    });
  } catch (error) {
    fail(error);
  }
}

async function signInWithGoogle(): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  begin('googleSignIn');
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);
    useAuthStore.setState({
      session: 'signedIn',
      user: toAuthUser(credential.user),
      profile: null,
      pendingAction: null,
      errorKey: null,
    });
    // Google sign-ins go through the same server profile handling as email/password accounts.
    void syncAccountProfile(credential.user);
  } catch (error) {
    fail(error);
  }
}

async function sendPasswordReset(email: string): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  begin('passwordReset');
  try {
    const target = email.trim();
    await authApi.forgotPassword(target);
    useAuthStore.setState({
      pendingAction: null,
      errorKey: null,
      notice: { kind: 'passwordResetSent', email: target },
    });
  } catch (error) {
    fail(error);
  }
}

async function resendVerificationEmail(email: string): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  const target = email.trim();
  if (!target) {
    useAuthStore.setState({ pendingAction: null, errorKey: 'auth.errors.invalidEmail' });
    return;
  }
  begin('verificationEmail');
  try {
    await authApi.resendVerification(target);
    useAuthStore.setState({
      pendingAction: null,
      errorKey: null,
      notice: { kind: 'verificationSent', email: target },
    });
  } catch (error) {
    fail(error);
  }
}

/** Re-sends the verification link for the signed-in legacy account without an email address. */
async function sendVerificationEmail(): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  const current = auth.currentUser;
  if (!current) {
    useAuthStore.setState({ pendingAction: null, errorKey: 'auth.errors.sessionInvalid' });
    return;
  }
  const email = current.email;
  if (!email) {
    useAuthStore.setState({ pendingAction: null, errorKey: 'auth.errors.invalidEmail' });
    return;
  }
  await resendVerificationEmail(email);
}

async function updatePassword(currentPassword: string, newPassword: string): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  const current = auth.currentUser;
  if (!current) {
    useAuthStore.setState({ pendingAction: null, errorKey: 'auth.errors.sessionInvalid' });
    return;
  }
  begin('passwordUpdate');
  try {
    const token = await current.getIdToken();
    await authApi.updatePassword(token, currentPassword, newPassword);
    useAuthStore.setState({
      pendingAction: null,
      errorKey: null,
      notice: { kind: 'passwordUpdated' },
    });
  } catch (error) {
    fail(error);
  }
}

async function deleteAccount(confirmUsername: string): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  const current = auth.currentUser;
  if (!current) {
    useAuthStore.setState({ pendingAction: null, errorKey: 'auth.errors.sessionInvalid' });
    return;
  }
  begin('accountDelete');
  try {
    const token = await current.getIdToken();
    await authApi.deleteAccount(token, confirmUsername);
    await firebaseSignOut(auth);
    useAuthStore.setState({
      session: 'signedOut',
      user: null,
      profile: null,
      pendingAction: null,
      errorKey: null,
      notice: { kind: 'accountDeleted' },
    });
  } catch (error) {
    fail(error);
  }
}

async function signOut(): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  begin('signOut');
  try {
    await firebaseSignOut(auth);
    useAuthStore.setState({
      session: 'signedOut',
      user: null,
      profile: null,
      pendingAction: null,
      errorKey: null,
      notice: { kind: 'signedOut' },
    });
  } catch (error) {
    fail(error);
  }
}

function clearFeedback(): void {
  useAuthStore.setState({ errorKey: null, notice: null });
}

export const useAuthStore = create<AuthStoreState>(() => ({
  initialized: false,
  available: false,
  session: 'signedOut',
  user: null,
  profile: null,
  pendingAction: null,
  errorKey: null,
  notice: null,
  initialize,
  signInWithEmail,
  createAccount,
  signInWithGoogle,
  sendPasswordReset,
  resendVerificationEmail,
  sendVerificationEmail,
  updatePassword,
  deleteAccount,
  signOut,
  clearFeedback,
}));

