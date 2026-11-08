import 'server-only';
import { createServerClient } from '@supabase/ssr';
import type { Client } from '@toymigo/api';
import { cookies } from 'next/headers';
import { env } from '../env';

/** The signed-in customer's client: RLS applies as that user. Never cached. */
export async function serverClient(): Promise<Client> {
  const store = await cookies();
  return createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the session cookie instead.
        }
      },
    },
  }) as unknown as Client;
}

export async function currentUser() {
  const client = await serverClient();
  const { data } = await client.auth.getUser();
  return { client, user: data.user };
}
