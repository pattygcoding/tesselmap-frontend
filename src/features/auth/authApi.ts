import { getApiBaseUrl } from '../../lib/apiBase';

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
   * the admin plan category (highest plan, unlimited AI uses).
   */
  async syncProfile(bearerToken: string): Promise<void> {
    await requestApi<unknown>('POST', 'users/bootstrap', {}, bearerToken);
  },
};
