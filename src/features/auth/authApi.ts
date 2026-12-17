import { getApiBaseUrl } from '@/lib/apiBase';

export interface RegisterAccountPayload {
  password: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  acceptedTerms: boolean;
  confirmedAge: boolean;
  _gotcha?: string;
}

export interface LoginResult {
  customToken: string;
  user: {
    uid: string;
    email: string | null;
    username: string | null;
    emailVerified: boolean;
  };
}

export interface AuthNoticeResult {
  messageKey?: string;
  requiresEmailVerification?: boolean;
  username?: string;
}

export type AccountPlanId = 'free' | 'pro_monthly' | 'credits_400' | 'credits_700' | 'admin';
export type AccountTier = 'free' | 'pro' | 'admin';

/** Billing/plan fields from the signed-in account's server profile. */
export interface AccountProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  tier: AccountTier;
  planId: AccountPlanId;
  unlimitedAi: boolean;
  creditsBalance: number;
}

const ACCOUNT_PLAN_IDS: readonly AccountPlanId[] = [
  'free',
  'pro_monthly',
  'credits_400',
  'credits_700',
  'admin',
];
const ACCOUNT_TIERS: readonly AccountTier[] = ['free', 'pro', 'admin'];

/** Shape check for the profile returned by `POST /api/users/bootstrap`. */
function isAccountProfile(value: unknown): value is AccountProfile {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.uid === 'string' &&
    typeof record.tier === 'string' &&
    (ACCOUNT_TIERS as readonly string[]).includes(record.tier) &&
    typeof record.planId === 'string' &&
    (ACCOUNT_PLAN_IDS as readonly string[]).includes(record.planId) &&
    typeof record.unlimitedAi === 'boolean' &&
    typeof record.creditsBalance === 'number' &&
    (record.email === null || typeof record.email === 'string') &&
    (record.displayName === null || typeof record.displayName === 'string')
  );
}

/**
 * Failed auth request. `code` is the stable API/Firebase code the UI maps to en.json copy;
 * raw server messages are never rendered.
 */
export class AuthApiError extends Error {
  readonly code: string | null;
  readonly lockedUntil: string | null;

  constructor(code: string | null, lockedUntil: string | null = null) {
    super(code ?? 'AUTH_REQUEST_FAILED');
    this.name = 'AuthApiError';
    this.code = code;
    this.lockedUntil = lockedUntil;
  }
}

function readErrorBody(payload: unknown): { code: string | null; lockedUntil: string | null } {
  if (typeof payload !== 'object' || payload === null) return { code: null, lockedUntil: null };
  const record = payload as { code?: unknown; lockedUntil?: unknown };
  return {
    code: typeof record.code === 'string' ? record.code : null,
    lockedUntil: typeof record.lockedUntil === 'string' ? record.lockedUntil : null,
  };
}

async function requestApi<T>(
  method: 'POST' | 'DELETE',
  path: string,
  body: unknown,
  bearerToken?: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthApiError('NETWORK');
  }
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const { code, lockedUntil } = readErrorBody(payload);
    throw new AuthApiError(code, lockedUntil);
  }
  return payload as T;
}

function requestAuth<T>(
  method: 'POST' | 'DELETE',
  path: string,
  body: unknown,
  bearerToken?: string,
): Promise<T> {
  return requestApi<T>(method, `auth/${path}`, body, bearerToken);
}

export const authApi = {
  register(payload: RegisterAccountPayload): Promise<AuthNoticeResult> {
    return requestAuth('POST', 'register', payload);
  },
  login(usernameOrEmail: string, password: string): Promise<LoginResult> {
    return requestAuth('POST', 'login', { usernameOrEmail, password });
  },
  forgotPassword(email: string): Promise<AuthNoticeResult> {
    return requestAuth('POST', 'forgot-password', { email });
  },
  resendVerification(email: string): Promise<AuthNoticeResult> {
    return requestAuth('POST', 'resend-verification', { email });
  },
  updatePassword(
    bearerToken: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<AuthNoticeResult> {
    return requestAuth('POST', 'update-password', { currentPassword, newPassword }, bearerToken);
  },
  deleteAccount(bearerToken: string, confirmUsername: string): Promise<AuthNoticeResult> {
    return requestAuth('DELETE', 'account', { confirmUsername }, bearerToken);
  },
  /**
   * Syncs the signed-in account's server profile (`POST /api/users/bootstrap`) after any sign-in
   * provider, so Google and email/password accounts go through the same data handling: the
   * verified email is the username, the registry entry exists, and ADMIN_EMAILS accounts receive
   * the admin plan category (highest plan, unlimited AI uses). Returns the plan fields for the
   * account tag, or null when the response is not a recognizable profile.
   */
  async syncProfile(bearerToken: string): Promise<AccountProfile | null> {
    const payload = await requestApi<unknown>('POST', 'users/bootstrap', {}, bearerToken);
    return isAccountProfile(payload) ? payload : null;
  },
};
