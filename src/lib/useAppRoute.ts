import { useCallback, useEffect, useState } from 'react';
import { parseAppRoute, routeToPath, type AppRoute } from './routes';

/**
 * Legacy `#/path` bookmarks: returns the clean path for the current hash, or null when the URL
 * has no hash route. Used once at startup and on later hash edits so old links still resolve.
 */
function cleanLegacyHash(): string | null {
  if (typeof window === 'undefined') return null;
  if (!window.location.hash.startsWith('#/')) return null;
  return routeToPath(parseAppRoute(window.location.hash.slice(1)));
}

function initialPathname(): string {
  if (typeof window === 'undefined') return '/';
  const cleaned = cleanLegacyHash();
  if (cleaned !== null) {
    window.history.replaceState(null, '', cleaned);
    return cleaned;
  }
  return window.location.pathname;
}

export function useAppRoute(): { route: AppRoute; navigate: (route: AppRoute) => void } {
  const [pathname, setPathname] = useState(initialPathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    const onHashChange = () => {
      const cleaned = cleanLegacyHash();
      if (cleaned === null) return;
      window.history.replaceState(null, '', cleaned);
      setPathname(cleaned);
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const navigate = useCallback((route: AppRoute) => {
    const next = routeToPath(route);
    if (window.location.pathname !== next || window.location.search || window.location.hash) {
      window.history.pushState(null, '', next);
    }
    setPathname(next);
  }, []);

  return { route: parseAppRoute(pathname), navigate };
}
