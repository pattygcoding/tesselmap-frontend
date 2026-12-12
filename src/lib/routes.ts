export type AppRoute = 'maps' | 'world-editor' | 'us-states-editor';

const WORLD_EDITOR_PATH = 'map/world';
const US_STATES_EDITOR_PATH = 'map/us-states';

/** Hash routing keeps deep links, reloads, and browser back/forward working on static hosts. */
export function parseAppRoute(hash: string): AppRoute {
  const path = hash
    .replace(/^#\/?/, '')
    .replace(/\/+$/, '')
    .trim();
  if (path === WORLD_EDITOR_PATH) return 'world-editor';
  if (path === US_STATES_EDITOR_PATH) return 'us-states-editor';
  return 'maps';
}

export function routeToHash(route: AppRoute): string {
  if (route === 'world-editor') return `#/${WORLD_EDITOR_PATH}`;
  if (route === 'us-states-editor') return `#/${US_STATES_EDITOR_PATH}`;
  return '#/';
}
