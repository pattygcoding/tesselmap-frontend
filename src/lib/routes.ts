import type { BaseMapId } from './contract/mapContract';

export type AppRoute =
  | 'landing'
  | 'maps'
  | 'saved-maps'
  | 'counties-gallery'
  | 'territories-gallery'
  | 'world-editor'
  | 'us-states-editor'
  | 'us-history-editor'
  | 'us-canada-editor'
  | 'canada-editor'
  | 'brazil-editor'
  | 'argentina-editor'
  | 'china-editor'
  | 'australia-editor'
  | 'uk-editor'
  | 'mexico-editor'
  | 'india-editor'
  | 'russia-editor'
  | 'italy-editor'
  | 'japan-editor'
  | 'spain-editor'
  | 'france-editor'
  | 'chile-editor'
  | 'bahamas-editor'
  | 'bangladesh-editor'
  | 'indonesia-editor'
  | 'egypt-editor'
  | 'colombia-editor'
  | 'germany-editor'
  | 'ukraine-editor'
  | 'kyrgyzstan-editor'
  | 'pakistan-editor'
  | 'north-korea-editor'
  | 'south-korea-editor'
  | 'turkey-editor'
  | 'norway-editor'
  | 'netherlands-editor'
  | 'sweden-editor'
  | 'new-zealand-editor'
  | 'poland-editor'
  | 'south-africa-editor'
  | 'europe-editor'
  | 'south-america-editor'
  | 'north-america-editor'
  | 'caribbean-editor'
  | 'africa-editor'
  | 'asia-editor'
  | 'middle-east-editor'
  | 'oceania-editor'
  | 'us-counties-all-editor'
  | 'us-counties-ak-editor'
  | 'us-counties-al-editor'
  | 'us-counties-az-editor'
  | 'us-counties-ar-editor'
  | 'us-counties-ca-editor'
  | 'us-counties-co-editor'
  | 'us-counties-ct-editor'
  | 'us-counties-de-editor'
  | 'us-counties-fl-editor'
  | 'us-counties-ga-editor'
  | 'us-counties-hi-editor'
  | 'us-counties-id-editor'
  | 'us-counties-il-editor'
  | 'us-counties-in-editor'
  | 'us-counties-ia-editor'
  | 'us-counties-ks-editor'
  | 'us-counties-ky-editor'
  | 'us-counties-la-editor'
  | 'us-counties-me-editor'
  | 'us-counties-md-editor'
  | 'us-counties-ma-editor'
  | 'us-counties-mi-editor'
  | 'us-counties-mn-editor'
  | 'us-counties-ms-editor'
  | 'us-counties-mo-editor'
  | 'us-counties-mt-editor'
  | 'us-counties-ne-editor'
  | 'us-counties-nv-editor'
  | 'us-counties-nh-editor'
  | 'us-counties-nj-editor'
  | 'us-counties-nm-editor'
  | 'us-counties-ny-editor'
  | 'us-counties-nc-editor'
  | 'us-counties-nd-editor'
  | 'us-counties-oh-editor'
  | 'us-counties-ok-editor'
  | 'us-counties-or-editor'
  | 'us-counties-pa-editor'
  | 'us-counties-ri-editor'
  | 'us-counties-sc-editor'
  | 'us-counties-sd-editor'
  | 'us-counties-tn-editor'
  | 'us-counties-tx-editor'
  | 'us-counties-ut-editor'
  | 'us-counties-vt-editor'
  | 'us-counties-va-editor'
  | 'us-counties-wa-editor'
  | 'us-counties-wv-editor'
  | 'us-counties-wi-editor'
  | 'us-counties-wy-editor'
  | 'us-territories-pr-editor'
  | 'us-territories-gu-editor'
  | 'us-territories-as-editor'
  | 'us-territories-vi-editor'
  | 'us-territories-mp-editor';

/** Editor route for every base map; used by import and the gallery links. */
export const EDITOR_ROUTE_BY_BASE_MAP: Readonly<Record<BaseMapId, AppRoute>> = {
  world: 'world-editor',
  us_states: 'us-states-editor',
  us_history: 'us-history-editor',
  us_counties: 'us-counties-all-editor',
  us_canada: 'us-canada-editor',
  canada: 'canada-editor',
  brazil: 'brazil-editor',
  argentina: 'argentina-editor',
  china: 'china-editor',
  australia: 'australia-editor',
  uk: 'uk-editor',
  mexico: 'mexico-editor',
  india: 'india-editor',
  russia: 'russia-editor',
  italy: 'italy-editor',
  japan: 'japan-editor',
  spain: 'spain-editor',
  france: 'france-editor',
  chile: 'chile-editor',
  bahamas: 'bahamas-editor',
  bangladesh: 'bangladesh-editor',
  indonesia: 'indonesia-editor',
  egypt: 'egypt-editor',
  colombia: 'colombia-editor',
  germany: 'germany-editor',
  ukraine: 'ukraine-editor',
  kyrgyzstan: 'kyrgyzstan-editor',
  pakistan: 'pakistan-editor',
  north_korea: 'north-korea-editor',
  south_korea: 'south-korea-editor',
  turkey: 'turkey-editor',
  norway: 'norway-editor',
  netherlands: 'netherlands-editor',
  sweden: 'sweden-editor',
  new_zealand: 'new-zealand-editor',
  poland: 'poland-editor',
  south_africa: 'south-africa-editor',
  europe: 'europe-editor',
  south_america: 'south-america-editor',
  north_america: 'north-america-editor',
  caribbean: 'caribbean-editor',
  africa: 'africa-editor',
  asia: 'asia-editor',
  middle_east: 'middle-east-editor',
  oceania: 'oceania-editor',
  us_counties_ak: 'us-counties-ak-editor',
  us_counties_al: 'us-counties-al-editor',
  us_counties_az: 'us-counties-az-editor',
  us_counties_ar: 'us-counties-ar-editor',
  us_counties_ca: 'us-counties-ca-editor',
  us_counties_co: 'us-counties-co-editor',
  us_counties_ct: 'us-counties-ct-editor',
  us_counties_de: 'us-counties-de-editor',
  us_counties_fl: 'us-counties-fl-editor',
  us_counties_ga: 'us-counties-ga-editor',
  us_counties_hi: 'us-counties-hi-editor',
  us_counties_id: 'us-counties-id-editor',
  us_counties_il: 'us-counties-il-editor',
  us_counties_in: 'us-counties-in-editor',
  us_counties_ia: 'us-counties-ia-editor',
  us_counties_ks: 'us-counties-ks-editor',
  us_counties_ky: 'us-counties-ky-editor',
  us_counties_la: 'us-counties-la-editor',
  us_counties_me: 'us-counties-me-editor',
  us_counties_md: 'us-counties-md-editor',
  us_counties_ma: 'us-counties-ma-editor',
  us_counties_mi: 'us-counties-mi-editor',
  us_counties_mn: 'us-counties-mn-editor',
  us_counties_ms: 'us-counties-ms-editor',
  us_counties_mo: 'us-counties-mo-editor',
  us_counties_mt: 'us-counties-mt-editor',
  us_counties_ne: 'us-counties-ne-editor',
  us_counties_nv: 'us-counties-nv-editor',
  us_counties_nh: 'us-counties-nh-editor',
  us_counties_nj: 'us-counties-nj-editor',
  us_counties_nm: 'us-counties-nm-editor',
  us_counties_ny: 'us-counties-ny-editor',
  us_counties_nc: 'us-counties-nc-editor',
  us_counties_nd: 'us-counties-nd-editor',
  us_counties_oh: 'us-counties-oh-editor',
  us_counties_ok: 'us-counties-ok-editor',
  us_counties_or: 'us-counties-or-editor',
  us_counties_pa: 'us-counties-pa-editor',
  us_counties_ri: 'us-counties-ri-editor',
  us_counties_sc: 'us-counties-sc-editor',
  us_counties_sd: 'us-counties-sd-editor',
  us_counties_tn: 'us-counties-tn-editor',
  us_counties_tx: 'us-counties-tx-editor',
  us_counties_ut: 'us-counties-ut-editor',
  us_counties_vt: 'us-counties-vt-editor',
  us_counties_va: 'us-counties-va-editor',
  us_counties_wa: 'us-counties-wa-editor',
  us_counties_wv: 'us-counties-wv-editor',
  us_counties_wi: 'us-counties-wi-editor',
  us_counties_wy: 'us-counties-wy-editor',
  us_territories_pr: 'us-territories-pr-editor',
  us_territories_gu: 'us-territories-gu-editor',
  us_territories_as: 'us-territories-as-editor',
  us_territories_vi: 'us-territories-vi-editor',
  us_territories_mp: 'us-territories-mp-editor',
};

/** Inverse lookup: the base map an editor route renders. */
export const EDITOR_BASE_MAP_BY_ROUTE: Readonly<Partial<Record<AppRoute, BaseMapId>>> =
  Object.fromEntries(
    (Object.entries(EDITOR_ROUTE_BY_BASE_MAP) as Array<[BaseMapId, AppRoute]>).map(
      ([baseMap, route]) => [route, baseMap],
    ),
  ) as Partial<Record<AppRoute, BaseMapId>>;

const PATH_BY_ROUTE: Readonly<Record<AppRoute, string>> = {
  landing: '',
  maps: 'maps',
  'saved-maps': 'saved-maps',
  'counties-gallery': 'map/us-counties',
  'territories-gallery': 'map/us-territories',
  'world-editor': 'map/world',
  'us-states-editor': 'map/us-states',
  'us-history-editor': 'map/us-history',
  'us-counties-all-editor': 'map/us-counties/all',
  'us-canada-editor': 'map/us-canada',
  'canada-editor': 'map/canada',
  'brazil-editor': 'map/brazil',
  'argentina-editor': 'map/argentina',
  'china-editor': 'map/china',
  'australia-editor': 'map/australia',
  'uk-editor': 'map/uk',
  'mexico-editor': 'map/mexico',
  'india-editor': 'map/india',
  'russia-editor': 'map/russia',
  'italy-editor': 'map/italy',
  'japan-editor': 'map/japan',
  'spain-editor': 'map/spain',
  'france-editor': 'map/france',
  'chile-editor': 'map/chile',
  'bahamas-editor': 'map/bahamas',
  'bangladesh-editor': 'map/bangladesh',
  'indonesia-editor': 'map/indonesia',
  'egypt-editor': 'map/egypt',
  'colombia-editor': 'map/colombia',
  'germany-editor': 'map/germany',
  'ukraine-editor': 'map/ukraine',
  'kyrgyzstan-editor': 'map/kyrgyzstan',
  'pakistan-editor': 'map/pakistan',
  'north-korea-editor': 'map/north-korea',
  'south-korea-editor': 'map/south-korea',
  'turkey-editor': 'map/turkey',
  'norway-editor': 'map/norway',
  'netherlands-editor': 'map/netherlands',
  'sweden-editor': 'map/sweden',
  'new-zealand-editor': 'map/new-zealand',
  'poland-editor': 'map/poland',
  'south-africa-editor': 'map/south-africa',
  'europe-editor': 'map/europe',
  'south-america-editor': 'map/south-america',
  'north-america-editor': 'map/north-america',
  'caribbean-editor': 'map/caribbean',
  'africa-editor': 'map/africa',
  'asia-editor': 'map/asia',
  'middle-east-editor': 'map/middle-east',
  'oceania-editor': 'map/oceania',
  'us-counties-ak-editor': 'map/us-counties/ak',
  'us-counties-al-editor': 'map/us-counties/al',
  'us-counties-ar-editor': 'map/us-counties/ar',
  'us-counties-az-editor': 'map/us-counties/az',
  'us-counties-ca-editor': 'map/us-counties/ca',
  'us-counties-co-editor': 'map/us-counties/co',
  'us-counties-ct-editor': 'map/us-counties/ct',
  'us-counties-de-editor': 'map/us-counties/de',
  'us-counties-fl-editor': 'map/us-counties/fl',
  'us-counties-ga-editor': 'map/us-counties/ga',
  'us-counties-hi-editor': 'map/us-counties/hi',
  'us-counties-id-editor': 'map/us-counties/id',
  'us-counties-il-editor': 'map/us-counties/il',
  'us-counties-in-editor': 'map/us-counties/in',
  'us-counties-ia-editor': 'map/us-counties/ia',
  'us-counties-ks-editor': 'map/us-counties/ks',
  'us-counties-ky-editor': 'map/us-counties/ky',
  'us-counties-la-editor': 'map/us-counties/la',
  'us-counties-me-editor': 'map/us-counties/me',
  'us-counties-md-editor': 'map/us-counties/md',
  'us-counties-ma-editor': 'map/us-counties/ma',
  'us-counties-mi-editor': 'map/us-counties/mi',
  'us-counties-mn-editor': 'map/us-counties/mn',
  'us-counties-ms-editor': 'map/us-counties/ms',
  'us-counties-mo-editor': 'map/us-counties/mo',
  'us-counties-mt-editor': 'map/us-counties/mt',
  'us-counties-ne-editor': 'map/us-counties/ne',
  'us-counties-nv-editor': 'map/us-counties/nv',
  'us-counties-nh-editor': 'map/us-counties/nh',
  'us-counties-nj-editor': 'map/us-counties/nj',
  'us-counties-nm-editor': 'map/us-counties/nm',
  'us-counties-ny-editor': 'map/us-counties/ny',
  'us-counties-nc-editor': 'map/us-counties/nc',
  'us-counties-nd-editor': 'map/us-counties/nd',
  'us-counties-oh-editor': 'map/us-counties/oh',
  'us-counties-ok-editor': 'map/us-counties/ok',
  'us-counties-or-editor': 'map/us-counties/or',
  'us-counties-pa-editor': 'map/us-counties/pa',
  'us-counties-ri-editor': 'map/us-counties/ri',
  'us-counties-sc-editor': 'map/us-counties/sc',
  'us-counties-sd-editor': 'map/us-counties/sd',
  'us-counties-tn-editor': 'map/us-counties/tn',
  'us-counties-tx-editor': 'map/us-counties/tx',
  'us-counties-ut-editor': 'map/us-counties/ut',
  'us-counties-vt-editor': 'map/us-counties/vt',
  'us-counties-va-editor': 'map/us-counties/va',
  'us-counties-wa-editor': 'map/us-counties/wa',
  'us-counties-wv-editor': 'map/us-counties/wv',
  'us-counties-wi-editor': 'map/us-counties/wi',
  'us-counties-wy-editor': 'map/us-counties/wy',
  'us-territories-pr-editor': 'map/us-territories/pr',
  'us-territories-gu-editor': 'map/us-territories/gu',
  'us-territories-as-editor': 'map/us-territories/as',
  'us-territories-vi-editor': 'map/us-territories/vi',
  'us-territories-mp-editor': 'map/us-territories/mp',
};

const ROUTE_BY_PATH = new Map<string, AppRoute>(
  (Object.entries(PATH_BY_ROUTE) as Array<[AppRoute, string]>).map(([route, path]) => [
    path,
    route,
  ]),
);

/**
 * Path routing keeps deep links, reloads, and browser back/forward navigation working without a
 * `#` fragment. The production build ships `index.html` as `404.html` so static hosts resolve
 * deep links to the app; the Vite dev server falls back to `index.html` the same way.
 */
export function parseAppRoute(pathname: string): AppRoute {
  const path = pathname
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')
    .replace(/^index\.html$/i, '')
    .trim();
  return ROUTE_BY_PATH.get(path) ?? 'landing';
}

export function routeToPath(route: AppRoute): string {
  const path = PATH_BY_ROUTE[route];
  return path ? `/${path}` : '/';
}
