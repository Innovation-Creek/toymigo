import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@toymigo/core/database';

export type Client = SupabaseClient<Database>;
// Typed from the whole result so supabase-js's success | failure union can't collapse T to null.
type Result = { data: unknown; error: { message: string } | null };

/** Throws the PostgREST error so callers never mistake a failure for "no rows". */
export function must<R extends Result>(result: R): NonNullable<R['data']> {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null || result.data === undefined) throw new Error('Expected data, got none');
  return result.data as NonNullable<R['data']>;
}

/** For writes that return no rows (update/delete/upsert without select): only errors matter. */
export function ok(result: Result): void {
  if (result.error) throw new Error(result.error.message);
}

/** For maybeSingle(): null means "not found"; errors still throw. */
export function maybe<R extends Result>(result: R): NonNullable<R['data']> | null {
  if (result.error) throw new Error(result.error.message);
  return (result.data ?? null) as NonNullable<R['data']> | null;
}
