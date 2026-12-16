import type { BaseMapId } from '../../lib/contract/mapContract';
import { getApiBaseUrl } from '../../lib/apiBase';
import { getFirebaseAuth } from '../../lib/firebase';
import { t, type MessageKey } from '../../i18n';

/** Must match SAVED_MAP_NAME_MAX_LENGTH in tesselmapper-backend saved-maps.helpers.ts. */
export const SAVED_MAP_NAME_MAX_LENGTH = 80;

export interface SavedMapSummary {
  id: string;
  name: string;
  baseMap: BaseMapId;
  /** ISO timestamp. */
  savedAt: string;
}

export interface SavedMapDetail extends SavedMapSummary {
  json: string;
}

export interface SavedMapsPageData {
  items: SavedMapSummary[];
  total: number;
  /** Plan allowance; null means unlimited. */
  limit: number | null;
  offset: number;
}

export interface SavedMapsQuota {
  total: number;
  limit: number | null;
}

export interface SaveSavedMapResult {
  record: SavedMapSummary;
  replaced: boolean;
  total: number;
  limit: number | null;
}

export interface DeleteSavedMapResult {
  deleted: true;
  total: number;
  limit: number | null;
}

/**
 * Failed saved-map request. `messageKey` is always a locale key the UI can render; raw server
 * messages and provider details are never shown.
 */
export class SavedMapsApiError extends Error {
  readonly code: string | null;
  readonly messageKey: MessageKey;
  readonly params?: Record<string, string | number>;

  constructor(
    code: string | null,
    messageKey: MessageKey,
    params?: Record<string, string | number>,
  ) {
    super(code ?? messageKey);
    this.name = 'SavedMapsApiError';
    this.code = code;
    this.messageKey = messageKey;
    this.params = params;
  }
}

const ERROR_MESSAGE_KEYS: Readonly<Record<string, MessageKey>> = {
  SAVED_MAPS_LIMIT_REACHED: 'saveMap.errors.limit',
  SAVED_MAP_INVALID: 'saveMap.errors.invalid',
  SAVED_MAP_TOO_LARGE: 'saveMap.errors.tooLarge',
  SAVED_MAP_NOT_FOUND: 'savedMaps.errors.notFound',
  AUTH_REQUIRED: 'savedMaps.errors.signInRequired',
  AUTH_TOKEN_INVALID: 'savedMaps.errors.signInRequired',
  AUTH_TOKEN_MALFORMED: 'savedMaps.errors.signInRequired',
  SAVED_MAPS_NOT_CONFIGURED: 'savedMaps.errors.unavailable',
  FIRESTORE_UNAVAILABLE: 'savedMaps.errors.unavailable',
};

function readErrorRecord(payload: unknown): {
  code: string | null;
  params?: Record<string, string | number>;
} {
  if (typeof payload !== 'object' || payload === null) return { code: null };
  const record = payload as { code?: unknown; messageParams?: unknown };
  const code = typeof record.code === 'string' ? record.code : null;
  let params: Record<string, string | number> | undefined;
  if (typeof record.messageParams === 'object' && record.messageParams !== null) {
    const entries = Object.entries(record.messageParams as Record<string, unknown>).filter(
      (entry): entry is [string, string | number] =>
        typeof entry[1] === 'string' || typeof entry[1] === 'number',
    );
    if (entries.length > 0) params = Object.fromEntries(entries);
  }
  return { code, params };
}

async function requireIdToken(): Promise<string> {
  const auth = getFirebaseAuth();
  const current = auth?.currentUser;
  if (!current) {
    throw new SavedMapsApiError(
      'SAVED_MAPS_SIGN_IN_REQUIRED',
      'savedMaps.errors.signInRequired',
    );
  }
  try {
    return await current.getIdToken();
  } catch {
    throw new SavedMapsApiError('AUTH_TOKEN_INVALID', 'savedMaps.errors.signInRequired');
  }
}

async function request<T>(
  method: 'GET' | 'PUT' | 'DELETE',
  path: string,
  fallbackKey: MessageKey,
  body?: unknown,
): Promise<T> {
  const token = await requireIdToken();
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/saved-maps${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new SavedMapsApiError('NETWORK', 'savedMaps.errors.network');
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const { code, params } = readErrorRecord(payload);
    throw new SavedMapsApiError(code, (code && ERROR_MESSAGE_KEYS[code]) || fallbackKey, params);
  }
  return payload as T;
}

export function listSavedMaps(
  options: { limit?: number; offset?: number } = {},
): Promise<SavedMapsPageData> {
  const limit = options.limit ?? 50;
  const offset = options.offset ?? 0;
  return request<SavedMapsPageData>(
    'GET',
    `?limit=${limit}&offset=${offset}`,
    'savedMaps.errors.load',
  );
}

export function fetchSavedMapsQuota(): Promise<SavedMapsQuota> {
  return request<SavedMapsQuota>('GET', '/quota', 'savedMaps.errors.load');
}

export async function fetchSavedMap(id: string): Promise<SavedMapDetail> {
  const response = await request<{ map: SavedMapDetail }>(
    'GET',
    `/${encodeURIComponent(id)}`,
    'savedMaps.errors.open',
  );
  return response.map;
}

export function saveSavedMap(payload: {
  name: string;
  baseMap: BaseMapId;
  json: string;
}): Promise<SaveSavedMapResult> {
  return request<SaveSavedMapResult>('PUT', '', 'saveMap.errors.unavailable', payload);
}

export function deleteSavedMapRequest(id: string): Promise<DeleteSavedMapResult> {
  return request<DeleteSavedMapResult>(
    'DELETE',
    `/${encodeURIComponent(id)}`,
    'savedMaps.errors.delete',
  );
}

/** Localized message for any saved-map failure, falling back when the error is unknown. */
export function savedMapsErrorMessage(error: unknown, fallbackKey: MessageKey): string {
  if (error instanceof SavedMapsApiError) return t(error.messageKey, error.params);
  return t(fallbackKey);
}
