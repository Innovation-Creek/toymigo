'use client';
import { createBrowserClient } from '@supabase/ssr';
import type { Client } from '@toymigo/api';
import { env } from '../env';

let client: Client | undefined;
export function browserClient(): Client {
  client ??= createBrowserClient(env.url, env.key) as unknown as Client;
  return client;
}
