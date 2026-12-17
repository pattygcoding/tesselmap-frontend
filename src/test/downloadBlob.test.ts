import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadBlob, OBJECT_URL_REVOKE_DELAY_MS } from '@/lib/downloadBlob';
import { downloadMapJson } from '@/lib/mapFile';
import { createDefaultMapDocument } from '@/features/editor/store/mapDefaults';
import { downloadSvgString } from '@/features/editor/export/downloadExport';

describe('blob downloads', () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const createObjectUrl = vi.fn((_blob: Blob) => 'blob:test-url');
  const revokeObjectUrl = vi.fn((_url: string) => undefined);
  const clicks: HTMLAnchorElement[] = [];
  let clickSpy: { mockRestore: () => void };

  beforeEach(() => {
    vi.useFakeTimers();
    clicks.length = 0;
    createObjectUrl.mockClear();
    revokeObjectUrl.mockClear();
    URL.createObjectURL = createObjectUrl as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeObjectUrl as unknown as typeof URL.revokeObjectURL;
    clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        clicks.push(this);
      });
  });

  afterEach(() => {
    clickSpy.mockRestore();
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
    vi.useRealTimers();
  });

  it('keeps the object URL alive after click so the browser can start the download', () => {
    downloadBlob(new Blob(['hello'], { type: 'text/plain' }), 'notes.txt');

    expect(createObjectUrl).toHaveBeenCalledTimes(1);
    expect(clicks).toHaveLength(1);
    expect(clicks[0]?.download).toBe('notes.txt');
    expect(clicks[0]?.getAttribute('href')).toBe('blob:test-url');
    expect(clicks[0]?.isConnected).toBe(false);
    expect(revokeObjectUrl).not.toHaveBeenCalled();

    vi.advanceTimersByTime(OBJECT_URL_REVOKE_DELAY_MS - 1);
    expect(revokeObjectUrl).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:test-url');
  });

  it('downloadSvgString adds the .svg extension and defers revocation', () => {
    downloadSvgString('<svg xmlns="http://www.w3.org/2000/svg"/>', 'my-map');

    expect(clicks[0]?.download).toBe('my-map.svg');
    expect(revokeObjectUrl).not.toHaveBeenCalled();
  });

  it('downloadMapJson writes the compact JSON and adds the map-file extension', () => {
    downloadMapJson(createDefaultMapDocument('world'));

    expect(clicks[0]?.download).toBe('tesselmapper-map.tesselmapper.json');
    const blob = createObjectUrl.mock.calls[0]?.[0];
    expect(blob?.type).toBe('application/json;charset=utf-8');
    expect(revokeObjectUrl).not.toHaveBeenCalled();
  });
});
