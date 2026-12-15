import { create } from 'zustand';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';
import type { MessageKey } from '../../i18n';
import { getFirebaseAuth } from '../../lib/firebase';
import { getFirebaseWebConfigResolution } from '../../lib/firebaseConfig';
import { authErrorToMessageKey, readAuthErrorCode } from './authErrors';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
}

export type AuthNotice =
  | { kind: 'passwordResetSent'; email: string }
  | { kind: 'verificationSent'; email: string }
  | { kind: 'signedOut' };

export type AuthPendingAction =
  | 'emailSignIn'
  | 'emailSignUp'
  | 'googleSignIn'
  | 'passwordReset'
  | 'verificationEmail'
  | 'signOut'
  | null;

export interface AuthStoreState {
  initialized: boolean;
  available: boolean;
  session: 'signedOut' | 'signedIn';
  user: AuthUser | null;
  pendingAction: AuthPendingAction;
  errorKey: MessageKey | null;
  notice: AuthNotice | null;
  initialize: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  createAccount: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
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
    errorKey: authErrorToMessageKey(readAuthErrorCode(error)),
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
        pendingAction: null,
        errorKey: null,
      });
    },
    (error) => {
      useAuthStore.setState({
        initialized: true,
        available: true,
        session: 'signedOut',
        user: null,
        pendingAction: null,
        errorKey: authErrorToMessageKey(readAuthErrorCode(error)),
      });
    },
  );
}

async function signInWithEmail(email: string, password: string): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  begin('emailSignIn');
  try {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    useAuthStore.setState({
      session: 'signedIn',
      user: toAuthUser(credential.user),
      pendingAction: null,
      errorKey: null,
    });
  } catch (error) {
    fail(error);
  }
}

async function createAccount(email: string, password: string): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  begin('emailSignUp');
  try {
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    useAuthStore.setState({
      session: 'signedIn',
      user: toAuthUser(credential.user),
      pendingAction: null,
      errorKey: null,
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
      pendingAction: null,
      errorKey: null,
    });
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
    await sendPasswordResetEmail(auth, target);
    useAuthStore.setState({
      pendingAction: null,
      errorKey: null,
      notice: { kind: 'passwordResetSent', email: target },
    });
  } catch (error) {
    fail(error);
  }
}

async function sendVerificationEmail(): Promise<void> {
  const auth = activeAuth();
  if (!auth) return;
  const current = auth.currentUser;
  if (!current) {
    useAuthStore.setState({ pendingAction: null, errorKey: 'auth.errors.sessionInvalid' });
    return;
  }
  begin('verificationEmail');
  try {
    await sendEmailVerification(current);
    useAuthStore.setState({
      pendingAction: null,
      errorKey: null,
      notice: { kind: 'verificationSent', email: current.email ?? '' },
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
  pendingAction: null,
  errorKey: null,
  notice: null,
  initialize,
  signInWithEmail,
  createAccount,
  signInWithGoogle,
  sendPasswordReset,
  sendVerificationEmail,
  signOut,
  clearFeedback,
}));

