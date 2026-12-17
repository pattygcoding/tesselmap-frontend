import { EXPORT_HEIGHT, EXPORT_WIDTH } from './composeExportSvg';
import { downloadBlob, scheduleObjectUrlRevoke } from '@/lib/downloadBlob';
import { t } from '@/i18n';

export function slugifyFilename(title: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'tesselmapper-world';
}

export function downloadSvgString(svgString: string, filename: string): void {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  downloadBlob(blob, filename.endsWith('.svg') ? filename : `${filename}.svg`);
}

async function rasterizeSvg(
  svgString: string,
  scale: number,
  mimeType: 'image/png' | 'image/jpeg',
  quality?: number,
): Promise<Blob> {
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      // Explicit dimensions keep SVG rasterization predictable in browsers that would otherwise
      // draw an SVG image at 0x0 before its intrinsic size is applied.
      image.width = EXPORT_WIDTH;
      image.height = EXPORT_HEIGHT;
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(t('editor.export.renderFailed')));
      image.src = url;
    });

    // Wait for the decoded raster when supported so drawImage never sees a blank SVG.
    if (typeof img.decode === 'function') {
      await img.decode().catch(() => undefined);
    }

    const canvas = document.createElement('canvas');
    canvas.width = EXPORT_WIDTH * scale;
    canvas.height = EXPORT_HEIGHT * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error(t('editor.export.encodeFailed')));
        },
        mimeType,
        quality,
      );
    });
  } finally {
    scheduleObjectUrlRevoke(url);
  }
}

export async function exportSvgAsPng(
  svgString: string,
  filename: string,
  scale = 2,
): Promise<void> {
  const pngBlob = await rasterizeSvg(svgString, scale, 'image/png');
  downloadBlob(pngBlob, filename.endsWith('.png') ? filename : `${filename}.png`);
}

/** JPEG has no alpha, but the export SVG paints an opaque full-bleed background rect. */
export async function exportSvgAsJpeg(
  svgString: string,
  filename: string,
  scale = 2,
  quality = 0.92,
): Promise<void> {
  const jpegBlob = await rasterizeSvg(svgString, scale, 'image/jpeg', quality);
  const lower = filename.toLowerCase();
  downloadBlob(
    jpegBlob,
    lower.endsWith('.jpg') || lower.endsWith('.jpeg') ? filename : `${filename}.jpg`,
  );
}
