/**
 * Blob URLs must stay alive after `click()`/`drawImage()`: Firefox and Safari begin reading the
 * download or SVG image asynchronously, and revoking in the same task can produce an empty file
 * or a blank rasterization. A generous delay keeps every download intact.
 */
export const OBJECT_URL_REVOKE_DELAY_MS = 30_000;

export function scheduleObjectUrlRevoke(url: string): void {
  window.setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_REVOKE_DELAY_MS);
}

/** Triggers a download for a Blob while keeping its object URL alive long enough to be read. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  scheduleObjectUrlRevoke(url);
}
