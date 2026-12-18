import { describe, expect, it } from 'vitest';
import { appPathForLink, appPathForNotification } from './links.ts';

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

describe('appPathForNotification', () => {
  it('opens the order a notification is about', () => {
    expect(appPathForNotification({ order_id: '3f1b2c4d-5e6f-4a1b-8c2d-0e9f8a7b6c5d', number: 'TM-1001' }))
      .toBe('/order/3f1b2c4d-5e6f-4a1b-8c2d-0e9f8a7b6c5d');
  });

  it('opens the ride-on a price or stock alert is about', () => {
    expect(appPathForNotification({ product_slug: 'trail-buggy' })).toBe('/product/trail-buggy');
  });

  it.each([null, undefined, {}, { order_id: '../settings' }, { order_id: 42 }, { product_slug: '../x' }, 'x'])('opens nothing for %j', (data) => {
    expect(appPathForNotification(data)).toBeNull();
  });
});
