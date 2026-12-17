import { describe, expect, it } from 'vitest';
import { signPreviewToken, verifyPreviewToken } from './preview.ts';

const key = 'k'.repeat(40);
const otherKey = 'z'.repeat(40);
const now = new Date('2026-12-17T10:00:00Z');
const at = (seconds: number) => new Date(now.getTime() + seconds * 1000);
const target = { entity: 'pages', id: '7d4c2a3e-1111-4222-8333-944455556666' } as const;

describe('preview tokens', () => {
  it('round-trips the previewed entity before expiry', async () => {
    const token = await signPreviewToken(key, target, now);
    expect(await verifyPreviewToken(key, token, at(60))).toEqual(target);
  });

  it('is URL-safe so it can sit in a path segment', async () => {
    const token = await signPreviewToken(key, target, now);
    expect(token).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });

  it('expires after fifteen minutes by default', async () => {
    const token = await signPreviewToken(key, target, now);
    expect(await verifyPreviewToken(key, token, at(899))).toEqual(target);
    expect(await verifyPreviewToken(key, token, at(900))).toBeNull();
  });

  it('rejects a token signed with another key', async () => {
    const token = await signPreviewToken(otherKey, target, now);
    expect(await verifyPreviewToken(key, token, now)).toBeNull();
  });

  it('rejects a token whose payload was changed', async () => {
    const [, sig] = (await signPreviewToken(key, target, now)).split('.');
    const forged = btoa(JSON.stringify({ entity: 'pages', id: '00000000-0000-4000-8000-000000000000', exp: 9e12 })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(await verifyPreviewToken(key, `${forged}.${sig}`, now)).toBeNull();
  });

  it.each(['', 'abc', 'a.b.c', '!!.??'])('rejects malformed token %j', async (token) => {
    expect(await verifyPreviewToken(key, token, now)).toBeNull();
  });

  it('refuses to sign with a short key', async () => {
    await expect(signPreviewToken('short', target, now)).rejects.toThrow(RangeError);
  });
});
