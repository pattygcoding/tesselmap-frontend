import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../features/auth/useAuthStore';

const authMocks = vi.hoisted(() => {
  const user = {
    uid: 'uid-1',
    email: 'user@example.com',
    displayName: 'Test User',
    emailVerified: false,
  };
  const auth = { currentUser: null };
  return {
    user,
    auth,
    signIn: vi.fn(),
    signUp: vi.fn(),
    popup: vi.fn(),
    reset: vi.fn(),
    verify: vi.fn(),
    signOut: vi.fn(),
  };
});

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn(),
  signInWithEmailAndPassword: authMocks.signIn,
  createUserWithEmailAndPassword: authMocks.signUp,
  signInWithPopup: authMocks.popup,
  sendPasswordResetEmail: authMocks.reset,
  sendEmailVerification: authMocks.verify,
  signOut: authMocks.signOut,
  GoogleAuthProvider: class {
    setCustomParameters(): void {
      // The real provider stores the prompt=select_account hint; nothing to assert here.
    }
  },
}));

vi.mock('../lib/firebase', () => ({
  getFirebaseAuth: () => authMocks.auth,
}));

function resetStore(): void {
  useAuthStore.setState({
    initialized: true,
    available: true,
    session: 'signedOut',
    user: null,
    pendingAction: null,
    errorKey: null,
    notice: null,
  });
}

describe('auth store', () => {
  beforeEach(() => {
    authMocks.signIn.mockReset();
    authMocks.signUp.mockReset();
    authMocks.popup.mockReset();
    authMocks.reset.mockReset();
    authMocks.verify.mockReset();
    authMocks.signOut.mockReset();
    authMocks.auth.currentUser = null;
    resetStore();
  });

  it('signs in with email/password and maps the Firebase user into the store', async () => {
    authMocks.signIn.mockResolvedValue({ user: authMocks.user });

    await useAuthStore.getState().signInWithEmail('  user@example.com  ', 'secret1');

    const state = useAuthStore.getState();
    expect(authMocks.signIn).toHaveBeenCalledWith(authMocks.auth, 'user@example.com', 'secret1');
    expect(state.session).toBe('signedIn');
    expect(state.user).toEqual({
      uid: 'uid-1',
      email: 'user@example.com',
      displayName: 'Test User',
      emailVerified: false,
    });
    expect(state.pendingAction).toBeNull();
    expect(state.errorKey).toBeNull();
  });

  it('maps a rejected credential to the actionable error key and clears the pending state', async () => {
    authMocks.signIn.mockRejectedValue({ code: 'auth/invalid-credential' });

    await useAuthStore.getState().signInWithEmail('user@example.com', 'wrong');

    const state = useAuthStore.getState();
    expect(state.session).toBe('signedOut');
    expect(state.user).toBeNull();
    expect(state.pendingAction).toBeNull();
    expect(state.errorKey).toBe('auth.errors.invalidCredential');
  });

  it('creates an account and enters the signed-in state', async () => {
    authMocks.signUp.mockResolvedValue({ user: authMocks.user });

    await useAuthStore.getState().createAccount('user@example.com', 'secret1');

    expect(useAuthStore.getState().session).toBe('signedIn');
    expect(useAuthStore.getState().user?.uid).toBe('uid-1');
  });

  it('records a password-reset notice without changing the session', async () => {
    authMocks.reset.mockResolvedValue(undefined);

    await useAuthStore.getState().sendPasswordReset('user@example.com');

    const state = useAuthStore.getState();
    expect(state.session).toBe('signedOut');
    expect(state.notice).toEqual({ kind: 'passwordResetSent', email: 'user@example.com' });
    expect(state.pendingAction).toBeNull();
  });

  it('signs out, clears the user, and leaves a status notice', async () => {
    useAuthStore.setState({ session: 'signedIn', user: authMocks.user });
    authMocks.signOut.mockResolvedValue(undefined);

    await useAuthStore.getState().signOut();

    const state = useAuthStore.getState();
    expect(state.session).toBe('signedOut');
    expect(state.user).toBeNull();
    expect(state.notice).toEqual({ kind: 'signedOut' });
  });
});
