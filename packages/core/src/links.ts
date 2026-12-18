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

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The app route a push notification opens (data from the order-status and product-alert triggers). */
export function appPathForNotification(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) return null;
  const { order_id: orderId, product_slug: slug } = data as Record<string, unknown>;
  if (typeof orderId === 'string' && GUID.test(orderId)) return `/order/${orderId}`;
  if (typeof slug === 'string' && new RegExp(`^${SLUG}$`).test(slug)) return `/product/${slug}`;
  return null;
}
