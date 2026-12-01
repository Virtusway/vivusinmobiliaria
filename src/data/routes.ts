import routeData from './routes.json';
export const SITE_URL = 'https://vivusinmobiliaria.com';

export const locales = ['es', 'en', 'ca', 'fr'] as const;
export type Locale = (typeof locales)[number];

export type MigratedRoute = {
  locale: Locale;
  path: string;
  sourceUrl: string;
  title: string;
  description: string;
  alternates: Partial<Record<Locale, string>>;
  bodyClass: string;
  contentFile: string;
  group: string;
  noindex?: boolean;
};

export const migratedRoutes: readonly MigratedRoute[] = routeData.map((route): MigratedRoute => {
  const locale = locales.find((locale) => locale === route.locale);
  if (!locale) throw new Error(`Invalid route locale: ${route.locale}`);
  return { ...route, locale };
});

export function normalizePath(pathname: string) {
  if (pathname === '') return '/';
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return clean.endsWith('/') ? clean : `${clean}/`;
}

export function routeForPath(pathname: string) {
  const path = normalizePath(pathname);
  return migratedRoutes.find((route) => route.path === path);
}
