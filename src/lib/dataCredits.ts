import { t, type MessageKey } from '@/i18n';

/**
 * Upstream boundary-data sources behind the topologies in `public/topo/`.
 *
 * Licensing is recorded once here so the app footer, the landing footer, the export credit line,
 * and `THIRD_PARTY_NOTICES.md` stay in sync. Adding a map from a new source means adding a credit
 * here, a label + license pair in `en.json`, and a row in the notices file — see AGENTS.md §7.
 * `src/test/dataCredits.test.ts` fails until every download host in `scripts/` is listed below.
 *
 * Only public-domain, CC0, or CC BY 4.0 sources with their credit shipped are allowed here.
 * Share-alike (ODbL, CC BY-SA), non-commercial, and API-terms sources (Google, Mapbox, HERE) are
 * not usable in a commercial product.
 */
export interface DataCredit {
  /** Stable id used as a React key and in tests. */
  id: 'naturalEarth' | 'geoBoundaries' | 'usCensus';
  /** Display name (proper noun), resolved from `en.json`. */
  labelKey: MessageKey;
  /** Short license label, e.g. "CC BY 4.0, simplified". */
  licenseKey: MessageKey;
  /** Upstream page linked from the footer credits. */
  url: string;
  /** Hosts the topology build scripts may download this source from. */
  hosts: readonly string[];
}

export const DATA_CREDITS: readonly DataCredit[] = [
  {
    id: 'naturalEarth',
    labelKey: 'credits.naturalEarth',
    licenseKey: 'credits.naturalEarthLicense',
    url: 'https://www.naturalearthdata.com/',
    // Natural Earth is public domain; the vector repo is hosted on raw.githubusercontent.com.
    hosts: ['www.naturalearthdata.com', 'naturalearthdata.com', 'raw.githubusercontent.com'],
  },
  {
    id: 'geoBoundaries',
    labelKey: 'credits.geoBoundaries',
    licenseKey: 'credits.geoBoundariesLicense',
    url: 'https://www.geoboundaries.org/',
    hosts: ['www.geoboundaries.org', 'geoboundaries.org'],
  },
  {
    id: 'usCensus',
    labelKey: 'credits.usCensus',
    licenseKey: 'credits.usCensusLicense',
    url: 'https://www.census.gov/geographies/mapping-files.html',
    hosts: ['www.census.gov', 'tigerweb.geo.census.gov'],
  },
];

/** Every upstream host the topology build scripts are allowed to download from. */
export const ALLOWED_DATA_HOSTS: readonly string[] = DATA_CREDITS.flatMap((credit) => credit.hosts);

/** Host without `www.`, used in raster exports where a link is not clickable. */
export function creditSite(credit: DataCredit): string {
  return new URL(credit.url).hostname.replace(/^www\./, '');
}

/**
 * One-line attribution embedded in SVG/PNG/JPEG exports. geoBoundaries (CC BY 4.0) requires its
 * name, the license note, an indication that the geometry is simplified, and a reachable site.
 */
export function exportCreditText(): string {
  const sources = DATA_CREDITS.map((credit) =>
    t('credits.sourceWithSite', {
      name: t(credit.labelKey),
      license: t(credit.licenseKey),
      site: creditSite(credit),
    }),
  ).join(', ');
  return t('credits.exportLine', { sources });
}
