export type AppRoute =
  | 'maps'
  | 'world-editor'
  | 'us-states-editor'
  | 'europe-editor';

const WORLD_EDITOR_PATH = 'map/world';
const US_STATES_EDITOR_PATH = 'map/us-states';
const EUROPE_EDITOR_PATH = 'map/europe';

/** Hash routing keeps deep links, reloads, and browser back/forward working on static hosts. */
export function parseAppRoute(hash: string): AppRoute {
  const path = hash
    .replace(/^#\/?/, '')
    .replace(/\/+$/, '')
    .trim();
  if (path === WORLD_EDITOR_PATH) return 'world-editor';
  if (path === US_STATES_EDITOR_PATH) return 'us-states-editor';
  if (path === EUROPE_EDITOR_PATH) return 'europe-editor';
  return 'maps';
}

export function routeToHash(route: AppRoute): string {
  if (route === 'world-editor') return `#/${WORLD_EDITOR_PATH}`;
  if (route === 'us-states-editor') return `#/${US_STATES_EDITOR_PATH}`;
  if (route === 'europe-editor') return `#/${EUROPE_EDITOR_PATH}`;
  return '#/';
}
