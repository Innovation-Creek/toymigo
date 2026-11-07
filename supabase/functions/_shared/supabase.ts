import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { HttpError } from './http.ts';

function env(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

/** Service-role client: bypasses RLS. Only for server-owned writes. */
export function adminClient(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
}

/** Caller's JWT client: RLS applies as that user. */
export function userClient(req: Request): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
}

export async function requireUser(req: Request): Promise<{ user: User; client: SupabaseClient }> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '');
  if (!token) throw new HttpError(401, 'unauthorized', 'Please sign in.');
  const client = userClient(req);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, 'unauthorized', 'Please sign in.');
  return { user: data.user, client };
}

/** Staff check: role + MFA (public.can), evaluated as the caller. */
export async function requireStaff(req: Request, role: string) {
  const ctx = await requireUser(req);
  const { data, error } = await ctx.client.rpc('can', { wanted: role });
  if (error || data !== true) throw new HttpError(403, 'forbidden', 'You need the right role and MFA for this.');
  return ctx;
}
