// CMS links are written as web paths (/c/off-road). The app has its own route names for the same screens.
const SLUG = '([a-z0-9]+(?:-[a-z0-9]+)*)';
const ROUTES: [RegExp, (slug?: string) => string][] = [
  [new RegExp(`^/c/${SLUG}$`), (s) => `/category/${s}`],
  [new RegExp(`^/products/${SLUG}$`), (s) => `/product/${s}`],
  [new RegExp(`^/info/${SLUG}$`), (s) => `/info/${s}`],
  [/^\/search$/, () => '/search'],
  [/^\/$/, () => '/'],
];

/** The app route for a CMS web path, or null when the app has no such screen (or it isn't a path). */
export function appPathForLink(link: string): string | null {
  const path = link.split(/[?#]/)[0] ?? '';
  for (const [re, to] of ROUTES) {
    const m = re.exec(path);
    if (m) return to(m[1]);
  }
  return null;
}
