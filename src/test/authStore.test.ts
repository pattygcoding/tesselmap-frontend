import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { AuthApiError } from '@/features/auth/authApi';
import type { RegisterAccountPayload } from '@/features/auth/authApi';

const apiMocks = vi.hoisted(() => ({
  register: vi.fn(),
  login: vi.fn(),
  forgotPassword: vi.fn(),
  resendVerification: vi.fn(),
  updatePassword: vi.fn(),
  deleteAccount: vi.fn(),
  syncProfile: vi.fn(),
}));

vi.mock('@/features/auth/authApi', () => ({
  authApi: apiMocks,
  AuthApiError: class AuthApiError extends Error {
    code: string | null;
    lockedUntil: string | null;
    constructor(code: string | null, lockedUntil: string | null = null) {
      super(code ?? 'AUTH_REQUEST_FAILED');
      this.code = code;
      this.lockedUntil = lockedUntil;
    }
  },
}));

const authMocks = vi.hoisted(() => {
  const user = {
    uid: 'uid-1',
    email: 'user@example.com',
    displayName: 'patty',
    emailVerified: true,
    getIdToken: vi.fn(async () => 'id-token-1'),
  };
  return {
    user,
    auth: {
      currentUser: null as null | { email: string | null; getIdToken: () => Promise<string> },
    },
    customToken: vi.fn(),
    popup: vi.fn(),
    signOut: vi.fn(),
  };
});

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn(),
  signInWithCustomToken: authMocks.customToken,
  signInWithPopup: authMocks.popup,
  signOut: authMocks.signOut,
  GoogleAuthProvider: class {
    setCustomParameters(): void {
      // The real provider stores the prompt=select_account hint; nothing to assert here.
    }
  },
}));

vi.mock('@/lib/firebase', () => ({
  getFirebaseAuth: () => authMocks.auth,
}));

const REGISTER_PAYLOAD: RegisterAccountPayload = {
  password: 'Str0ng!Pass',
  firstName: 'Patty',
  lastName: 'Smith',
  email: 'Patty@Example.com',
  phoneNumber: '',
  acceptedTerms: true,
  confirmedAge: true,
};

function resetStore(): void {
  useAuthStore.setState({
    initialized: true,
    available: true,
    session: 'signedOut',
    user: null,
    profile: null,
    pendingAction: null,
    errorKey: null,
    notice: null,
  });
}

describe('auth store', () => {
  beforeEach(() => {
    apiMocks.register.mockReset();
    apiMocks.login.mockReset();
    apiMocks.forgotPassword.mockReset();
    apiMocks.resendVerification.mockReset();
    apiMocks.updatePassword.mockReset();
    apiMocks.deleteAccount.mockReset();
    apiMocks.syncProfile.mockReset();
    apiMocks.syncProfile.mockResolvedValue(null);
    authMocks.customToken.mockReset();
    authMocks.popup.mockReset();
    authMocks.signOut.mockReset();
    authMocks.auth.currentUser = null;
    resetStore();
  });

  it('signs in through the API and exchanges the custom token for a Firebase session', async () => {
    apiMocks.login.mockResolvedValue({
      customToken: 'custom-token-1',
      user: { uid: 'uid-1', email: 'user@example.com', username: 'patty', emailVerified: true },
    });
    authMocks.customToken.mockResolvedValue({ user: authMocks.user });

    await useAuthStore.getState().signInWithEmail('  patty  ', 'Str0ng!Pass');

    const state = useAuthStore.getState();
    expect(apiMocks.login).toHaveBeenCalledWith('patty', 'Str0ng!Pass');
    expect(authMocks.customToken).toHaveBeenCalledWith(authMocks.auth, 'custom-token-1');
    expect(state.session).toBe('signedIn');
    expect(state.user).toEqual({
      uid: 'uid-1',
      email: 'user@example.com',
      displayName: 'patty',
      emailVerified: true,
    });
    expect(state.pendingAction).toBeNull();
    expect(state.errorKey).toBeNull();
    // Signing in also syncs the server profile with the same handling for every provider.
    await vi.waitFor(() => expect(apiMocks.syncProfile).toHaveBeenCalledWith('id-token-1'));
  });

  it('stores the plan profile returned by the server after sign-in', async () => {
    apiMocks.login.mockResolvedValue({
      customToken: 'custom-token-1',
      user: { uid: 'uid-1', email: 'user@example.com', username: 'patty', emailVerified: true },
    });
    authMocks.customToken.mockResolvedValue({ user: authMocks.user });
    apiMocks.syncProfile.mockResolvedValue({
      uid: 'uid-1',
      email: 'user@example.com',
      displayName: 'patty',
      tier: 'pro',
      planId: 'pro_monthly',
      unlimitedAi: false,
      creditsBalance: 120,
    });

    await useAuthStore.getState().signInWithEmail('patty', 'Str0ng!Pass');

    await vi.waitFor(() =>
      expect(useAuthStore.getState().profile).toMatchObject({
        uid: 'uid-1',
        tier: 'pro',
        planId: 'pro_monthly',
      }),
    );
  });

  it('clears the plan profile on sign out', async () => {
    useAuthStore.setState({
      session: 'signedIn',
      user: authMocks.user,
      profile: {
        uid: 'uid-1',
        email: 'user@example.com',
        displayName: 'patty',
        tier: 'admin',
        planId: 'admin',
        unlimitedAi: true,
        creditsBalance: 0,
      },
    });
    authMocks.signOut.mockResolvedValue(undefined);

    await useAuthStore.getState().signOut();

    expect(useAuthStore.getState().profile).toBeNull();
  });

  it('maps a backend credential failure to the actionable error key', async () => {
    apiMocks.login.mockRejectedValue(new AuthApiError('INVALID_CREDENTIAL'));

    await useAuthStore.getState().signInWithEmail('patty', 'wrong');

    const state = useAuthStore.getState();
    expect(state.session).toBe('signedOut');
    expect(state.user).toBeNull();
    expect(state.pendingAction).toBeNull();
    expect(state.errorKey).toBe('auth.errors.invalidCredential');
    expect(authMocks.customToken).not.toHaveBeenCalled();
  });

  it('maps a locked account to its copy key', async () => {
    apiMocks.login.mockRejectedValue(new AuthApiError('ACCOUNT_LOCKED', '2026-12-15T00:15:00.000Z'));

    await useAuthStore.getState().signInWithEmail('patty', 'wrong');

    expect(useAuthStore.getState().errorKey).toBe('auth.errors.accountLocked');
  });

  it('maps an unverified email to the verification copy key', async () => {
    apiMocks.login.mockRejectedValue(new AuthApiError('EMAIL_VERIFICATION_REQUIRED'));

    await useAuthStore.getState().signInWithEmail('patty', 'Str0ng!Pass');

    expect(useAuthStore.getState().errorKey).toBe('auth.errors.emailVerificationRequired');
  });

  it('registers an account without signing in and leaves the verification notice', async () => {
    apiMocks.register.mockResolvedValue({ messageKey: 'auth.notice.accountCreated' });

    await useAuthStore.getState().createAccount(REGISTER_PAYLOAD);

    const state = useAuthStore.getState();
    expect(apiMocks.register).toHaveBeenCalledWith(REGISTER_PAYLOAD);
    expect(state.session).toBe('signedOut');
    expect(state.user).toBeNull();
    expect(state.pendingAction).toBeNull();
    expect(state.notice).toEqual({ kind: 'accountCreated', email: 'patty@example.com' });
    expect(authMocks.customToken).not.toHaveBeenCalled();
  });

  it('surfaces an email that is already registered', async () => {
    apiMocks.register.mockRejectedValue(new AuthApiError('EMAIL_IN_USE'));

    await useAuthStore.getState().createAccount(REGISTER_PAYLOAD);

    expect(useAuthStore.getState().errorKey).toBe('auth.errors.emailInUse');
    expect(useAuthStore.getState().pendingAction).toBeNull();
  });

  it('signs in with Google through the popup provider and syncs the server profile', async () => {
    authMocks.popup.mockResolvedValue({ user: authMocks.user });

    await useAuthStore.getState().signInWithGoogle();

    expect(useAuthStore.getState().session).toBe('signedIn');
    expect(useAuthStore.getState().user?.displayName).toBe('patty');
    // Google sign-ins go through the same profile sync as email/password accounts.
    await vi.waitFor(() => expect(apiMocks.syncProfile).toHaveBeenCalledWith('id-token-1'));
  });

  it('keeps the session when the best-effort profile sync fails', async () => {
    apiMocks.syncProfile.mockRejectedValue(new AuthApiError('NETWORK'));
    authMocks.popup.mockResolvedValue({ user: authMocks.user });

    await useAuthStore.getState().signInWithGoogle();

    expect(useAuthStore.getState().session).toBe('signedIn');
    expect(useAuthStore.getState().errorKey).toBeNull();
    await vi.waitFor(() => expect(apiMocks.syncProfile).toHaveBeenCalled());
  });

  it('records a password-reset notice without changing the session', async () => {
    apiMocks.forgotPassword.mockResolvedValue({ messageKey: 'auth.notice.passwordResetSent' });

    await useAuthStore.getState().sendPasswordReset('user@example.com');

    const state = useAuthStore.getState();
    expect(apiMocks.forgotPassword).toHaveBeenCalledWith('user@example.com');
    expect(state.session).toBe('signedOut');
    expect(state.notice).toEqual({ kind: 'passwordResetSent', email: 'user@example.com' });
    expect(state.pendingAction).toBeNull();
  });

  it('resends the verification email by address and leaves a notice', async () => {
    apiMocks.resendVerification.mockResolvedValue({ messageKey: 'auth.notice.verificationSent' });

    await useAuthStore.getState().resendVerificationEmail('user@example.com');

    expect(apiMocks.resendVerification).toHaveBeenCalledWith('user@example.com');
    expect(useAuthStore.getState().notice).toEqual({ kind: 'verificationSent', email: 'user@example.com' });
  });

  it('updates the password with the current ID token', async () => {
    authMocks.auth.currentUser = { email: 'user@example.com', getIdToken: vi.fn(async () => 'id-token-1') };
    apiMocks.updatePassword.mockResolvedValue({ messageKey: 'auth.notice.passwordUpdated' });

    await useAuthStore.getState().updatePassword('Str0ng!Pass', 'N3w!Passw0rd');

    expect(apiMocks.updatePassword).toHaveBeenCalledWith('id-token-1', 'Str0ng!Pass', 'N3w!Passw0rd');
    expect(useAuthStore.getState().notice).toEqual({ kind: 'passwordUpdated' });
  });

  it('deletes the account with the current ID token, signs out, and leaves a notice', async () => {
    authMocks.auth.currentUser = { email: 'user@example.com', getIdToken: vi.fn(async () => 'id-token-1') };
    apiMocks.deleteAccount.mockResolvedValue({ messageKey: 'auth.notice.accountDeleted' });
    authMocks.signOut.mockResolvedValue(undefined);
    useAuthStore.setState({ session: 'signedIn', user: authMocks.user });

    await useAuthStore.getState().deleteAccount('patty');

    expect(apiMocks.deleteAccount).toHaveBeenCalledWith('id-token-1', 'patty');
    expect(authMocks.signOut).toHaveBeenCalledWith(authMocks.auth);
    const state = useAuthStore.getState();
    expect(state.session).toBe('signedOut');
    expect(state.user).toBeNull();
    expect(state.notice).toEqual({ kind: 'accountDeleted' });
  });

  it('keeps the session when account deletion is rejected', async () => {
    authMocks.auth.currentUser = { email: 'user@example.com', getIdToken: vi.fn(async () => 'id-token-1') };
    apiMocks.deleteAccount.mockRejectedValue(new AuthApiError('USERNAME_CONFIRMATION_FAILED'));
    useAuthStore.setState({ session: 'signedIn', user: authMocks.user });

    await useAuthStore.getState().deleteAccount('wrong');

    const state = useAuthStore.getState();
    expect(state.session).toBe('signedIn');
    expect(state.errorKey).toBe('auth.errors.deleteAccountConfirmMismatch');
    expect(authMocks.signOut).not.toHaveBeenCalled();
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
