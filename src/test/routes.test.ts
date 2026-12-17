import { describe, expect, it } from 'vitest';
import { parseAppRoute, routeToPath, type AppRoute } from '@/lib/routes';

describe('app routes', () => {
  const EDITOR_CASES: ReadonlyArray<[string, AppRoute]> = [
    ['map/world', 'world-editor'],
    ['map/us-states', 'us-states-editor'],
    ['map/us-history', 'us-history-editor'],
    ['map/us-counties/all', 'us-counties-all-editor'],
    ['map/us-canada', 'us-canada-editor'],
    ['map/canada', 'canada-editor'],
    ['map/brazil', 'brazil-editor'],
    ['map/argentina', 'argentina-editor'],
    ['map/china', 'china-editor'],
    ['map/australia', 'australia-editor'],
    ['map/uk', 'uk-editor'],
    ['map/mexico', 'mexico-editor'],
    ['map/india', 'india-editor'],
    ['map/russia', 'russia-editor'],
    ['map/italy', 'italy-editor'],
    ['map/japan', 'japan-editor'],
    ['map/spain', 'spain-editor'],
    ['map/france', 'france-editor'],
    ['map/chile', 'chile-editor'],
    ['map/bahamas', 'bahamas-editor'],
    ['map/bangladesh', 'bangladesh-editor'],
    ['map/indonesia', 'indonesia-editor'],
    ['map/egypt', 'egypt-editor'],
    ['map/colombia', 'colombia-editor'],
    ['map/germany', 'germany-editor'],
    ['map/ukraine', 'ukraine-editor'],
    ['map/kyrgyzstan', 'kyrgyzstan-editor'],
    ['map/pakistan', 'pakistan-editor'],
    ['map/north-korea', 'north-korea-editor'],
    ['map/south-korea', 'south-korea-editor'],
    ['map/turkey', 'turkey-editor'],
    ['map/norway', 'norway-editor'],
    ['map/sweden', 'sweden-editor'],
    ['map/netherlands', 'netherlands-editor'],
    ['map/new-zealand', 'new-zealand-editor'],
    ['map/poland', 'poland-editor'],
    ['map/south-africa', 'south-africa-editor'],
    ['map/europe', 'europe-editor'],
    ['map/south-america', 'south-america-editor'],
    ['map/north-america', 'north-america-editor'],
    ['map/caribbean', 'caribbean-editor'],
    ['map/africa', 'africa-editor'],
    ['map/asia', 'asia-editor'],
    ['map/middle-east', 'middle-east-editor'],
    ['map/oceania', 'oceania-editor'],
    ['map/us-counties/ak', 'us-counties-ak-editor'],
    ['map/us-counties/al', 'us-counties-al-editor'],
    ['map/us-counties/az', 'us-counties-az-editor'],
    ['map/us-counties/ar', 'us-counties-ar-editor'],
    ['map/us-counties/ca', 'us-counties-ca-editor'],
    ['map/us-counties/co', 'us-counties-co-editor'],
    ['map/us-counties/ct', 'us-counties-ct-editor'],
    ['map/us-counties/de', 'us-counties-de-editor'],
    ['map/us-counties/fl', 'us-counties-fl-editor'],
    ['map/us-counties/ga', 'us-counties-ga-editor'],
    ['map/us-counties/hi', 'us-counties-hi-editor'],
    ['map/us-counties/id', 'us-counties-id-editor'],
    ['map/us-counties/il', 'us-counties-il-editor'],
    ['map/us-counties/in', 'us-counties-in-editor'],
    ['map/us-counties/ia', 'us-counties-ia-editor'],
    ['map/us-counties/ks', 'us-counties-ks-editor'],
    ['map/us-counties/ky', 'us-counties-ky-editor'],
    ['map/us-counties/la', 'us-counties-la-editor'],
    ['map/us-counties/me', 'us-counties-me-editor'],
    ['map/us-counties/md', 'us-counties-md-editor'],
    ['map/us-counties/ma', 'us-counties-ma-editor'],
    ['map/us-counties/mi', 'us-counties-mi-editor'],
    ['map/us-counties/mn', 'us-counties-mn-editor'],
    ['map/us-counties/ms', 'us-counties-ms-editor'],
    ['map/us-counties/mo', 'us-counties-mo-editor'],
    ['map/us-counties/mt', 'us-counties-mt-editor'],
    ['map/us-counties/ne', 'us-counties-ne-editor'],
    ['map/us-counties/nv', 'us-counties-nv-editor'],
    ['map/us-counties/nh', 'us-counties-nh-editor'],
    ['map/us-counties/nj', 'us-counties-nj-editor'],
    ['map/us-counties/nm', 'us-counties-nm-editor'],
    ['map/us-counties/ny', 'us-counties-ny-editor'],
    ['map/us-counties/nc', 'us-counties-nc-editor'],
    ['map/us-counties/nd', 'us-counties-nd-editor'],
    ['map/us-counties/oh', 'us-counties-oh-editor'],
    ['map/us-counties/ok', 'us-counties-ok-editor'],
    ['map/us-counties/or', 'us-counties-or-editor'],
    ['map/us-counties/pa', 'us-counties-pa-editor'],
    ['map/us-counties/ri', 'us-counties-ri-editor'],
    ['map/us-counties/sc', 'us-counties-sc-editor'],
    ['map/us-counties/sd', 'us-counties-sd-editor'],
    ['map/us-counties/tn', 'us-counties-tn-editor'],
    ['map/us-counties/tx', 'us-counties-tx-editor'],
    ['map/us-counties/ut', 'us-counties-ut-editor'],
    ['map/us-counties/vt', 'us-counties-vt-editor'],
    ['map/us-counties/va', 'us-counties-va-editor'],
    ['map/us-counties/wa', 'us-counties-wa-editor'],
    ['map/us-counties/wv', 'us-counties-wv-editor'],
    ['map/us-counties/wi', 'us-counties-wi-editor'],
    ['map/us-counties/wy', 'us-counties-wy-editor'],
    ['map/us-territories/pr', 'us-territories-pr-editor'],
    ['map/us-territories/gu', 'us-territories-gu-editor'],
    ['map/us-territories/as', 'us-territories-as-editor'],
    ['map/us-territories/vi', 'us-territories-vi-editor'],
    ['map/us-territories/mp', 'us-territories-mp-editor'],
  ];

  it('maps paths to the landing page, gallery, county gallery, or an editor', () => {
    expect(parseAppRoute('')).toBe('landing');
    expect(parseAppRoute('/')).toBe('landing');
    expect(parseAppRoute('/maps')).toBe('maps');
    expect(parseAppRoute('/maps/')).toBe('maps');
    expect(parseAppRoute('/saved-maps')).toBe('saved-maps');
    expect(parseAppRoute('/saved-maps/')).toBe('saved-maps');
    expect(parseAppRoute('/map/us-counties')).toBe('counties-gallery');
    expect(parseAppRoute('/map/us-counties/')).toBe('counties-gallery');
    expect(parseAppRoute('/map/us-territories')).toBe('territories-gallery');
    expect(parseAppRoute('/map/us-territories/')).toBe('territories-gallery');
    expect(parseAppRoute('/index.html')).toBe('landing');
    expect(parseAppRoute('/unknown')).toBe('landing');
    expect(parseAppRoute('#/maps')).toBe('landing');

    for (const [path, route] of EDITOR_CASES) {
      expect(parseAppRoute(`/${path}`)).toBe(route);
      expect(parseAppRoute(`/${path}/`)).toBe(route);
    }
  });

  it('builds clean paths for navigation without a hash fragment', () => {
    expect(routeToPath('landing')).toBe('/');
    expect(routeToPath('maps')).toBe('/maps');
    expect(routeToPath('saved-maps')).toBe('/saved-maps');
    expect(routeToPath('counties-gallery')).toBe('/map/us-counties');
    expect(routeToPath('territories-gallery')).toBe('/map/us-territories');
    for (const [path, route] of EDITOR_CASES) {
      expect(routeToPath(route)).toBe(`/${path}`);
      expect(routeToPath(route)).not.toContain('#');
    }
  });
});
