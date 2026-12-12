import { useCallback, useEffect, useState } from 'react';
import { parseAppRoute, routeToHash, type AppRoute } from './routes';

export function useAppRoute(): { route: AppRoute; navigate: (route: AppRoute) => void } {
  const [hash, setHash] = useState(() =>
    typeof window === 'undefined' ? '' : window.location.hash,
  );

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((route: AppRoute) => {
    const next = routeToHash(route);
    if (window.location.hash !== next) window.location.hash = next;
  }, []);

  return { route: parseAppRoute(hash), navigate };
}
