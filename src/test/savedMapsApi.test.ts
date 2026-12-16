import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The API client reads the signed-in Firebase user for its ID token. Mock only the module that
 * resolves the SDK instance; the request layer itself runs against a stubbed fetch.
 */
const authState = vi.hoisted(() => ({
  currentUser: null as { getIdToken: () => Promise<string> } | null,
}));

vi.mock('../lib/firebase', () => ({
  getFirebaseAuth: () =>
    authState.currentUser ? { currentUser: authState.currentUser } : null,
}));

import {
  SavedMapsApiError,
  deleteSavedMapRequest,
  fetchSavedMap,
  fetchSavedMapsQuota,
  listSavedMaps,
  saveSavedMap,
  savedMapsErrorMessage,
} from '../features/savedMaps/savedMapsApi';

function jsonResponse(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

const fetchMock = vi.fn<typeof fetch>();

const SUMMARY = {
  id: 'map_0123456789abcdef01234567',
  name: 'Weekly report',
  baseMap: 'world',
  savedAt: '2026-12-16T12:00:00.000Z',
};

describe('saved maps API client', () => {
  beforeEach(() => {
    authState.currentUser = { getIdToken: async () => 'id-token' };
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    authState.currentUser = null;
  });

  it('lists with the signed-in token and the requested page', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ items: [SUMMARY], total: 1, limit: 10, offset: 24 }),
    );

    const data = await listSavedMaps({ limit: 48, offset: 24 });

    expect(data).toEqual({ items: [SUMMARY], total: 1, limit: 10, offset: 24 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/saved-maps?limit=48&offset=24');
    expect(init).toMatchObject({
      method: 'GET',
      headers: expect.objectContaining({ Authorization: 'Bearer id-token' }),
    });
  });

  it('fetches the quota probe and one saved map detail', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ total: 3, limit: 500 }))
      .mockResolvedValueOnce(jsonResponse({ map: { ...SUMMARY, json: '{"tm":1,"m":"world"}' } }));

    await expect(fetchSavedMapsQuota()).resolves.toEqual({ total: 3, limit: 500 });
    await expect(fetchSavedMap(SUMMARY.id)).resolves.toMatchObject({
      id: SUMMARY.id,
      json: '{"tm":1,"m":"world"}',
    });

    expect(fetchMock.mock.calls[0][0]).toContain('/api/saved-maps/quota');
    expect(fetchMock.mock.calls[1][0]).toContain(`/api/saved-maps/${SUMMARY.id}`);
  });

  it('sends the compact JSON payload on save', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ record: SUMMARY, replaced: false, total: 1, limit: 10 }),
    );

    const result = await saveSavedMap({
      name: 'Weekly report',
      baseMap: 'world',
      json: '{"tm":1,"m":"world"}',
    });

    expect(result).toMatchObject({ replaced: false, total: 1, limit: 10 });
    const [, init] = fetchMock.mock.calls[0];
    expect(init).toMatchObject({ method: 'PUT' });
    expect(JSON.parse(String(init?.body))).toEqual({
      name: 'Weekly report',
      baseMap: 'world',
      json: '{"tm":1,"m":"world"}',
    });
  });

  it('maps the server limit error and renders its message params', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          code: 'SAVED_MAPS_LIMIT_REACHED',
          message: 'The saved map limit for this plan is 10.',
          messageKey: 'saveMap.errors.limit',
          messageParams: { limit: 10 },
        },
        403,
      ),
    );

    let caught: unknown;
    try {
      await saveSavedMap({ name: 'x', baseMap: 'world', json: '{"tm":1,"m":"world"}' });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(SavedMapsApiError);
    expect(caught).toMatchObject({
      code: 'SAVED_MAPS_LIMIT_REACHED',
      messageKey: 'saveMap.errors.limit',
      params: { limit: 10 },
    });
    expect(savedMapsErrorMessage(caught, 'saveMap.errors.unavailable')).toContain('10');
  });

  it('deletes by id and reports network failures with a locale key', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ deleted: true, total: 0, limit: 10 }));
    await expect(deleteSavedMapRequest(SUMMARY.id)).resolves.toEqual({
      deleted: true,
      total: 0,
      limit: 10,
    });
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'DELETE' });

    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    let caught: unknown;
    try {
      await listSavedMaps();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(SavedMapsApiError);
    expect(caught).toMatchObject({ messageKey: 'savedMaps.errors.network' });
  });

  it('refuses to call the API when no account is signed in', async () => {
    authState.currentUser = null;

    let caught: unknown;
    try {
      await listSavedMaps();
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(SavedMapsApiError);
    expect(caught).toMatchObject({ messageKey: 'savedMaps.errors.signInRequired' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
