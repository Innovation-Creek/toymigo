import { describe, expect, it } from 'vitest';
import { appPathForLink, appPathForNotification, whatsappChatUrl } from './links.ts';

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

describe('whatsappChatUrl', () => {
  it('opens a chat with the support number and a greeting', () => {
    expect(whatsappChatUrl('+233558346251')).toBe('https://wa.me/233558346251?text=Hello%20ToyMigo%2C%20I%20need%20help%20with%20');
  });
  it('gives no link for a missing or malformed number', () => {
    expect(whatsappChatUrl(null)).toBeNull();
    expect(whatsappChatUrl('0558346251')).toBeNull();
    expect(whatsappChatUrl('+233 55 834')).toBeNull();
  });
});
