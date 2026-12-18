import { describe, expect, it } from 'vitest';
import { setProductAlert } from './alerts.ts';
import type { Client } from './client.ts';

function fake(insertError: { code: string } | null = null) {
  const calls: unknown[] = [];
  const chain = (op: string) => {
    const q = {
      eq: (col: string, v: unknown) => { calls.push([op, 'eq', col, v]); return q; },
      then: (resolve: (r: unknown) => void) => resolve({ error: null }),
    };
    return q;
  };
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    from: () => ({
      insert: async (row: unknown) => { calls.push(['insert', row]); return { error: insertError }; },
      delete: () => chain('delete'),
    }),
  } as unknown as Client;
  return { client, calls };
}

describe('setProductAlert', () => {
  it('turns an alert on for the signed-in customer', async () => {
    const { client, calls } = fake();
    await setProductAlert(client, 'p1', 'back_in_stock', true);
    expect(calls).toEqual([['insert', { user_id: 'u1', product_id: 'p1', kind: 'back_in_stock' }]]);
  });
  it('treats an alert that is already on as done', async () => {
    const { client } = fake({ code: '23505' });
    await expect(setProductAlert(client, 'p1', 'price_drop', true)).resolves.toBeUndefined();
  });
  it('turns an alert off', async () => {
    const { client, calls } = fake();
    await setProductAlert(client, 'p1', 'price_drop', false);
    expect(calls).toEqual([['delete', 'eq', 'product_id', 'p1'], ['delete', 'eq', 'kind', 'price_drop'], ['delete', 'eq', 'user_id', 'u1']]);
  });
});
