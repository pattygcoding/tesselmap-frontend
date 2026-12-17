import type { CanonicalMapDocument } from '@/lib/contract/mapContract';
import {
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  type WorldGeometryBundle,
} from '@/geo/useWorldGeometry';
import { layoutLabels } from '@/geo/labelLayout';
import { isDarkHex } from '@/features/editor/color/colorUtils';
import { t } from '@/i18n';
import { exportCreditText } from '@/lib/dataCredits';

export const EXPORT_WIDTH = 1600;
export const EXPORT_HEIGHT = 960;

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export interface ComposeExportOptions {
  doc: CanonicalMapDocument;
  geometry: WorldGeometryBundle;
  includeWatermark?: boolean;
}

export function composeExportSvg({
  doc,
  geometry,
  includeWatermark = true,
}: ComposeExportOptions): string {
  const { display, legend, regions } = doc;
  const darkBg = isDarkHex(display.backgroundColor);
  const textPrimary = darkBg ? '#F2F0E9' : '#0F172A';
  const textMuted = darkBg ? '#A3A29A' : '#475569';
  const cardBg = darkBg ? 'rgba(16, 39, 27, 0.90)' : 'rgba(255, 255, 255, 0.94)';
  const cardBorder = darkBg ? '#385C47' : '#CBD5E1';
  const colorByCat = new Map(legend.map((c) => [c.id, c.color]));

  const hasTitle = display.showTitle && Boolean(doc.title.trim());
  const hasSubtitle = display.showSubtitle && Boolean(doc.subtitle?.trim());
  const caveatText = display.showCaveat ? (doc.caveat ?? '').trim() : '';
  const hasCaveat = caveatText.length > 0;
  const headerH = hasTitle ? (hasSubtitle ? 104 : 74) : 28;
  const footerH = hasCaveat ? 48 : 24;

  const scale = Math.min(
    (EXPORT_WIDTH - 64) / MAP_VIEWBOX_WIDTH,
    (EXPORT_HEIGHT - headerH - footerH) / MAP_VIEWBOX_HEIGHT,
  );
  const ox = (EXPORT_WIDTH - MAP_VIEWBOX_WIDTH * scale) / 2;
  const oy = headerH + (EXPORT_HEIGHT - headerH - footerH - MAP_VIEWBOX_HEIGHT * scale) / 2;

  const brokenParents = new Set(
    geometry.subdivisions
      .map((subdivision) => subdivision.parentIso3)
      .filter((parentIso3): parentIso3 is string => Boolean(parentIso3)),
  );
  const fillFor = (regionId: string) => {
    const assigned = regions[regionId];
    return assigned ? (colorByCat.get(assigned.categoryId) ?? display.unassignedColor) : display.unassignedColor;
  };

  const countryPaths = geometry.countries
    .filter((c) => !brokenParents.has(c.iso3))
    .map(
      (c) =>
        `<path d="${c.d}" fill="${fillFor(c.iso3)}" stroke="${display.borderColor}" stroke-width="${display.borderWidth}" stroke-linejoin="round" />`,
    )
    .join('\n');

  const subdivisionPaths = geometry.subdivisions
    .map(
      (s) =>
        `<path d="${s.d}" fill="${fillFor(s.iso3)}" stroke="${display.borderColor}" stroke-width="${display.borderWidth}" stroke-linejoin="round" />`,
    )
    .join('\n');

  const territorySvg = geometry.territories
    .map((territory) => {
      const frame = territory.frame;
      return `<g>
<rect x="${frame.x.toFixed(2)}" y="${frame.y.toFixed(2)}" width="${frame.width.toFixed(2)}" height="${frame.height.toFixed(2)}" rx="8" fill="none" stroke="${cardBorder}" stroke-width="1" stroke-dasharray="4 4" />
<text x="${(frame.x + frame.width / 2).toFixed(2)}" y="${(frame.y + 15).toFixed(2)}" text-anchor="middle" font-size="11" font-weight="600" fill="${textMuted}">${escapeXml(territory.name)}</text>
<path d="${territory.d}" fill="${fillFor(territory.code)}" stroke="${display.borderColor}" stroke-width="${display.borderWidth}" stroke-linejoin="round" />
</g>`;
    })
    .join('\n');

  const labelLayout = display.showCountryNames
    ? layoutLabels(geometry.labelCandidates, {
        transform: { x: 0, y: 0, k: 1 },
        width: MAP_VIEWBOX_WIDTH,
        height: MAP_VIEWBOX_HEIGHT,
        fontSize: 8.5,
        minScreenArea: 90,
      })
    : [];
  const labelsSvg = labelLayout
    .map((label) => {
      const dark = isDarkHex(fillFor(label.iso3));
      const textFill = dark ? '#FFFFFF' : '#07130D';
      const halo = dark ? 'rgba(7, 19, 13, 0.85)' : 'rgba(255, 255, 255, 0.9)';
      return `<text x="${label.x.toFixed(2)}" y="${label.y.toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-size="${label.fontSize}" font-weight="600" fill="${textFill}" stroke="${halo}" stroke-width="1.7" paint-order="stroke" stroke-linejoin="round">${escapeXml(label.name)}</text>`;
    })
    .join('\n');

  const microPins = display.showMicrostates
    ? geometry.microstatePins
        .map((m) => {
          const assigned = regions[m.iso3];
          const fill = assigned
            ? (colorByCat.get(assigned.categoryId) ?? display.unassignedColor)
            : display.unassignedColor;
          const stroke = assigned ? '#FFFFFF' : '#385C47';
          const r = assigned ? 4.4 : 3.2;
          return `<circle cx="${m.x.toFixed(2)}" cy="${m.y.toFixed(2)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.15" />`;
        })
        .join('\n')
    : '';

  let legendSvg = '';
  if (display.showLegend && legend.length > 0) {
    const rowH = 28;
    const pad = 16;
    const cardW = 290;
    const cardH = pad * 2 + 22 + legend.length * rowH;
    let lx = 36;
    let ly = EXPORT_HEIGHT - footerH - cardH - 16;
    if (display.legendPosition === 'bottom-right') lx = EXPORT_WIDTH - cardW - 36;
    if (display.legendPosition === 'top-left') ly = headerH + 16;
    if (display.legendPosition === 'top-right') {
      lx = EXPORT_WIDTH - cardW - 36;
      ly = headerH + 16;
    }

    const rows = legend
      .map((cat, i) => {
        const ry = ly + pad + 28 + i * rowH;
        return `<rect x="${lx + pad}" y="${ry - 12}" width="16" height="16" rx="4" fill="${cat.color}" />
<text x="${lx + pad + 26}" y="${ry + 1}" font-size="14" font-weight="500" fill="${textPrimary}">${escapeXml(cat.label || t('common.untitled'))}</text>`;
      })
      .join('\n');

    legendSvg = `<g id="legend">
<rect x="${lx}" y="${ly}" width="${cardW}" height="${cardH}" rx="12" fill="${cardBg}" stroke="${cardBorder}" stroke-width="1.2" />
<text x="${lx + pad}" y="${ly + pad + 11}" font-size="12" font-weight="700" letter-spacing="0.08em" fill="${textMuted}">${t('editor.export.legendHeading')}</text>
${rows}
</g>`;
  }

  const titleSvg = hasTitle
    ? `<text x="${EXPORT_WIDTH / 2}" y="48" text-anchor="middle" font-size="30" font-weight="700" fill="${textPrimary}">${escapeXml(doc.title)}</text>`
    : '';
  const subtitleSvg =
    hasTitle && hasSubtitle && doc.subtitle
      ? `<text x="${EXPORT_WIDTH / 2}" y="78" text-anchor="middle" font-size="16" fill="${textMuted}">${escapeXml(doc.subtitle)}</text>`
      : '';
  const caveatSvg = hasCaveat
    ? `<text x="36" y="${EXPORT_HEIGHT - 26}" font-size="12" fill="${textMuted}">${escapeXml(caveatText)}</text>`
    : '';
  // CC BY 4.0 (geoBoundaries) requires the credit to travel with the map, so every image export
  // carries the boundary credit line plus a machine-readable copy in <metadata>.
  const creditText = exportCreditText();
  const creditSvg = `<text x="36" y="${EXPORT_HEIGHT - 10}" font-size="10" fill="${textMuted}">${escapeXml(creditText)}</text>`;
  const watermarkSvg = includeWatermark
    ? `<g opacity="0.68"><rect x="${EXPORT_WIDTH - 216}" y="${EXPORT_HEIGHT - 36}" width="184" height="24" rx="12" fill="${cardBg}" stroke="${cardBorder}" stroke-width="1" /><text x="${EXPORT_WIDTH - 124}" y="${EXPORT_HEIGHT - 20}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${textMuted}">${t('editor.export.watermark')}</text></g>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${EXPORT_WIDTH}" height="${EXPORT_HEIGHT}" viewBox="0 0 ${EXPORT_WIDTH} ${EXPORT_HEIGHT}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, Helvetica, Arial, sans-serif">
<metadata>${escapeXml(creditText)}</metadata>
<rect width="${EXPORT_WIDTH}" height="${EXPORT_HEIGHT}" fill="${display.backgroundColor}" />
${titleSvg}
${subtitleSvg}
<g transform="translate(${ox.toFixed(2)}, ${oy.toFixed(2)}) scale(${scale.toFixed(5)})">
<g id="countries">${countryPaths}</g>
${brokenParents.size > 0 ? `<g id="subdivisions">${subdivisionPaths}</g>` : ''}
${territorySvg ? `<g id="us-territories">${territorySvg}</g>` : ''}
${labelsSvg ? `<g id="country-labels">${labelsSvg}</g>` : ''}
<g id="microstates">${microPins}</g>
</g>
${legendSvg}
${caveatSvg}
${creditSvg}
${watermarkSvg}
</svg>`;
}
