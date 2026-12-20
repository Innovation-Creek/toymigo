import { describe, expect, it } from 'vitest';
import type { Client } from './client.ts';
import { CheckoutError, deleteAccount, previewPromo } from './checkout.ts';

const invoking = (result: { data: unknown; error: unknown }) => {
  const calls: unknown[] = [];
  const client = { functions: { invoke: async (name: string, opts: unknown) => { calls.push([name, opts]); return result; } } } as unknown as Client;
  return { client, calls };
};
const failing = (status: number, body: unknown) =>
  invoking({ data: null, error: Object.assign(new Error('x'), { context: new Response(JSON.stringify(body), { status }) }) });

describe('deleteAccount', () => {
  it('calls account-delete', async () => {
    const { client, calls } = invoking({ data: { deleted: true }, error: null });
    await deleteAccount(client);
    expect(calls).toEqual([['account-delete', { body: {} }]]);
  });

  it('passes on the function\'s plain-English reason', async () => {
    const { client } = failing(409, { error: { code: 'order_in_progress', message: 'You have an order in progress.' } });
    await expect(deleteAccount(client)).rejects.toEqual(new CheckoutError('order_in_progress', 'You have an order in progress.'));
  });

  it('reports a network problem when there is no readable answer', async () => {
    const { client } = invoking({ data: null, error: new Error('fetch failed') });
    await expect(deleteAccount(client)).rejects.toMatchObject({ code: 'network' });
  });
});

const rpcReturning = (data: unknown, error: unknown = null) => {
  const calls: unknown[] = [];
  const client = { rpc: async (fn: string, args: unknown) => { calls.push([fn, args]); return { data, error }; } } as unknown as Client;
  return { client, calls };
};

describe('previewPromo', () => {
  it('asks the server for the discount on this subtotal', async () => {
    const { client, calls } = rpcReturning(25000);
    await expect(previewPromo(client, 'demo10', 250000)).resolves.toBe(25000);
    expect(calls).toEqual([['promo_discount', { p_code: 'demo10', p_subtotal_pesewas: 250000 }]]);
  });

  it('gives null when the code does not apply', async () => {
    const { client } = rpcReturning(null);
    await expect(previewPromo(client, 'NOPE', 250000)).resolves.toBeNull();
  });

  it('fails loudly when the server errors', async () => {
    const { client } = rpcReturning(null, { message: 'boom', code: 'XX000' });
    await expect(previewPromo(client, 'DEMO10', 1)).rejects.toThrow();
  });
});
