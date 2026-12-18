import { describe, expect, it } from 'vitest';
import type { Client } from './client.ts';
import { postReview, ReviewError, reviewInputSchema, reviewSummary } from './reviews.ts';

describe('reviewSummary', () => {
  it('averages ratings to one decimal place', () => {
    expect(reviewSummary([{ rating: 5 }, { rating: 4 }, { rating: 4 }])).toEqual({ count: 3, average: 4.3 });
  });
  it('has no average without reviews', () => {
    expect(reviewSummary([])).toEqual({ count: 0, average: null });
  });
});

describe('reviewInputSchema', () => {
  it.each([0, 6, 3.5])('rejects a rating of %s', (rating) => {
    expect(reviewInputSchema.safeParse({ productId: '3f1b2c4d-5e6f-4a1b-8c2d-0e9f8a7b6c5d', rating }).success).toBe(false);
  });
  it('trims the text and drops it when blank', () => {
    expect(reviewInputSchema.parse({ productId: '3f1b2c4d-5e6f-4a1b-8c2d-0e9f8a7b6c5d', rating: 5, body: '   ' }).body).toBeUndefined();
  });
});

const inserting = (error: { code: string; message: string } | null) => {
  const rows: unknown[] = [];
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    from: () => ({ insert: async (row: unknown) => { rows.push(row); return { error }; } }),
  } as unknown as Client;
  return { client, rows };
};
const input = { productId: '3f1b2c4d-5e6f-4a1b-8c2d-0e9f8a7b6c5d', rating: 5, body: 'Great buggy' };

describe('postReview', () => {
  it('saves the review as the signed-in customer', async () => {
    const { client, rows } = inserting(null);
    await postReview(client, input);
    expect(rows).toEqual([{ product_id: input.productId, user_id: 'u1', rating: 5, body: 'Great buggy' }]);
  });
  it('explains that only buyers can review', async () => {
    const { client } = inserting({ code: '42501', message: 'new row violates row-level security policy' });
    await expect(postReview(client, input)).rejects.toEqual(new ReviewError('not_buyer', 'Only customers who bought this ride-on can review it.'));
  });
  it('explains a second review of the same product', async () => {
    const { client } = inserting({ code: '23505', message: 'duplicate key' });
    await expect(postReview(client, input)).rejects.toMatchObject({ code: 'already_reviewed' });
  });
});
