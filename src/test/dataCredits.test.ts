import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALLOWED_DATA_HOSTS, DATA_CREDITS, creditSite, exportCreditText } from '@/lib/dataCredits';
import { composeExportSvg } from '@/features/editor/export/composeExportSvg';
import { createDefaultMapDocument } from '@/features/editor/store/mapDefaults';
import type { WorldGeometryBundle } from '@/geo/useWorldGeometry';
import { t } from '@/i18n';

/** Enforces the map-data licensing rules in AGENTS.md §7. */
const SRC_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPTS_DIR = resolve(SRC_ROOT, '..', 'scripts');

function scriptUrls(): string[] {
  const urls: string[] = [];
  for (const entry of readdirSync(SCRIPTS_DIR)) {
    if (!entry.endsWith('.mjs')) continue;
    const text = readFileSync(join(SCRIPTS_DIR, entry), 'utf8');
    for (const match of text.matchAll(/https?:\/\/[^\s'"`)]+/g)) {
      urls.push(match[0].replace(/[.,;:]+$/, ''));
    }
  }
  return urls;
}

describe('map data credits', () => {
  it('topology build scripts download only from a credited host', () => {
    const violations = scriptUrls().filter(
      (url) => !ALLOWED_DATA_HOSTS.includes(new URL(url).hostname),
    );
    expect(
      violations,
      `Uncredited source host. Before using it, add a DataCredit in src/lib/dataCredits.ts, credits.* strings in en.json, and a THIRD_PARTY_NOTICES.md row (AGENTS.md §7):\n${violations.join('\n')}`,
    ).toEqual([]);
  });

  it('every credit resolves its copy and links over https to a host it lists', () => {
    for (const credit of DATA_CREDITS) {
      expect(credit.url.startsWith('https://'), credit.id).toBe(true);
      expect(credit.hosts, credit.id).toContain(new URL(credit.url).hostname);
      expect(t(credit.labelKey), credit.labelKey).not.toBe(credit.labelKey);
      expect(t(credit.licenseKey), credit.licenseKey).not.toBe(credit.licenseKey);
      expect(creditSite(credit), credit.id).not.toContain('www.');
    }
  });

  it('the export credit line names every source, its license, and its site', () => {
    const line = exportCreditText();
    expect(line.startsWith('Boundaries:')).toBe(true);
    for (const credit of DATA_CREDITS) {
      expect(line).toContain(t(credit.labelKey));
      expect(line).toContain(t(credit.licenseKey));
      expect(line).toContain(creditSite(credit));
    }
    // geoBoundaries' CC BY 4.0 terms: name, license, modification note, reachable site.
    expect(line).toContain('geoBoundaries');
    expect(line).toContain('CC BY 4.0');
    expect(line).toContain('simplified');
    expect(line).toContain('geoboundaries.org');
  });

  it('composed SVG exports carry the credit as metadata and as visible text', () => {
    const geometry: WorldGeometryBundle = {
      countries: [],
      subdivisions: [],
      territories: [],
      microstatePins: [],
      labelCandidates: [],
      catalog: [],
      nameByIso3: new Map(),
    };
    const svg = composeExportSvg({
      doc: createDefaultMapDocument(),
      geometry,
      includeWatermark: true,
    });
    const credit = exportCreditText();
    expect(svg).toContain(`<metadata>${credit}</metadata>`);
    expect(svg).toContain(`>${credit}</text>`);
  });
});
