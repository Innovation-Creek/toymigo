import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Client } from '@toymigo/api';
import { env } from '../env';

/**
 * Cookieless client for published catalogue/CMS data. Responses are cached for 5 minutes and
 * tagged so /api/revalidate (called on publish) can refresh them sooner.
 */
export function publicClient(tags: string[] = ['catalogue', 'content']): Client {
  return createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 300, tags } }) },
  }) as Client;
}

/** Same as publicClient but never cached: for staff previews of drafts. */
export function uncachedClient(): Client {
  return createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  }) as Client;
}
