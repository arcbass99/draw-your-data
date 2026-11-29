import { useEffect, useState } from 'react';

export type AppRoute = '/' | '/about-the-app' | '/about-the-developer';

const NAV_EVENT = 'dyd:navigate';

export function normalizeRoute(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if (cleaned === '/about-the-app') return '/about-the-app';
  if (cleaned === '/about-the-developer') return '/about-the-developer';
  return '/';
}

export function navigateTo(route: AppRoute): void {
  if (typeof window === 'undefined') return;
  const current = normalizeRoute(window.location.pathname);
  if (current !== route) {
    window.history.pushState(null, '', route);
  }
  window.dispatchEvent(new Event(NAV_EVENT));
}

export function useAppRoute(): AppRoute {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/',
  );

  useEffect(() => {
    const sync = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (route === '/about-the-app') {
      document.title = 'About the App | Draw Your Data';
    } else if (route === '/about-the-developer') {
      document.title = 'About the Developer | Draw Your Data';
    } else {
      document.title = 'Draw Your Data';
    }
  }, [route]);

  return route;
}
