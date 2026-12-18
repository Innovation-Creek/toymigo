// Product reviews: verified buyers post (RLS checks the purchase); staff approve before they show.
import { z } from 'zod';
import { maybe, type Client } from './client.ts';

export class ReviewError extends Error {
  constructor(public code: 'not_buyer' | 'already_reviewed' | 'not_signed_in' | 'failed', message: string) { super(message); }
}

export const reviewInputSchema = z.object({
  productId: z.guid(),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().max(2000).optional().transform((v) => v || undefined),
});
export type ReviewInput = z.input<typeof reviewInputSchema>;

export function reviewSummary(reviews: { rating: number }[]): { count: number; average: number | null } {
  if (reviews.length === 0) return { count: 0, average: null };
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  return { count: reviews.length, average: Math.round(average * 10) / 10 };
}

/** The signed-in customer's own review of a product (any status), or null. */
export async function getMyReview(client: Client, productId: string) {
  const { data } = await client.auth.getUser();
  if (!data.user) return null;
  return maybe(await client.from('reviews').select('rating, body, status').eq('product_id', productId).eq('user_id', data.user.id).maybeSingle());
}

export async function postReview(client: Client, input: ReviewInput): Promise<void> {
  const v = reviewInputSchema.parse(input);
  const { data } = await client.auth.getUser();
  if (!data.user) throw new ReviewError('not_signed_in', 'Sign in to write a review.');
  const { error } = await client.from('reviews').insert({ product_id: v.productId, user_id: data.user.id, rating: v.rating, body: v.body ?? null });
  if (!error) return;
  if (error.code === '42501') throw new ReviewError('not_buyer', 'Only customers who bought this ride-on can review it.');
  if (error.code === '23505') throw new ReviewError('already_reviewed', 'You have already reviewed this ride-on.');
  throw new ReviewError('failed', 'Could not send your review. Please try again.');
}
