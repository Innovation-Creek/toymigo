import { describe, expect, it } from 'vitest';
import type { Client } from './client.ts';
import { getPagePreview, toContacts } from './content.ts';

const invoking = (result: { data: unknown; error: unknown }) => {
  const calls: unknown[] = [];
  const client = { functions: { invoke: async (name: string, opts: unknown) => { calls.push([name, opts]); return result; } } } as unknown as Client;
  return { client, calls };
};

describe('getPagePreview', () => {
  const page = { slug: 'about', title: 'About', blocks: [], seo_description: null, status: 'draft', updated_at: '2026-12-17T10:00:00Z' };

  it('sends only the token to content-preview and returns the draft page', async () => {
    const { client, calls } = invoking({ data: { page }, error: null });
    expect(await getPagePreview(client, 'tok.sig')).toEqual(page);
    expect(calls).toEqual([['content-preview', { body: { token: 'tok.sig' } }]]);
  });

  it.each([401, 404])('returns null when the function answers %i (expired, forged or deleted)', async (status) => {
    const { client } = invoking({ data: null, error: Object.assign(new Error('rejected'), { context: { status } }) });
    expect(await getPagePreview(client, 'expired')).toBeNull();
  });

  it('throws when the function fails for another reason', async () => {
    const { client } = invoking({ data: null, error: Object.assign(new Error('boom'), { context: { status: 500 } }) });
    await expect(getPagePreview(client, 'tok.sig')).rejects.toThrow('Preview could not be loaded');
  });

  it('returns null when the response is not a page', async () => {
    const { client } = invoking({ data: { page: { title: 3 } }, error: null });
    expect(await getPagePreview(client, 'tok.sig')).toBeNull();
  });
});

describe('toContacts', () => {
  it('reads the public contact settings', () => {
    expect(toContacts({ company_name: 'Demo Ltd', support_phone: '+233200000000', support_email: 'help@example.com' }))
      .toEqual({ companyName: 'Demo Ltd', supportPhone: '+233200000000', supportEmail: 'help@example.com',
        whatsappUrl: 'https://wa.me/233200000000?text=Hello%20ToyMigo%2C%20I%20need%20help%20with%20' });
  });

  it('leaves out missing or non-text values', () => {
    expect(toContacts({ company_name: 42, support_phone: '' })).toEqual({ companyName: null, supportPhone: null, supportEmail: null, whatsappUrl: null });
  });
});
