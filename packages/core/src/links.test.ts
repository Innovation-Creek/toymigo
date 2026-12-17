import { describe, expect, it } from 'vitest';
import { appPathForLink } from './links.ts';

describe('appPathForLink', () => {
  it.each([
    ['/c/off-road', '/category/off-road'],
    ['/products/gt-roadster', '/product/gt-roadster'],
    ['/info/delivery', '/info/delivery'],
    ['/search', '/search'],
    ['/', '/'],
  ])('maps the web path %s to the app route %s', (link, path) => {
    expect(appPathForLink(link)).toBe(path);
  });

  it('drops a query string or fragment the app routes cannot use', () => {
    expect(appPathForLink('/c/off-road?sort=price#top')).toBe('/category/off-road');
  });

  it.each(['/account/orders', '/c/', '/c/Bad Slug', 'https://example.com', '', 'javascript:alert(1)'])('has no app route for %j', (link) => {
    expect(appPathForLink(link)).toBeNull();
  });
});
