// Stable JSON responses: success body, or { error: { code, message } }. Never echo internals.
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function handler(fn: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
    try {
      return await fn(req);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: { code: err.code, message: err.message } }, err.status);
      // Supabase errors are plain objects with a message/code, not Error instances.
      const e = err as { message?: string; code?: string };
      console.error('unhandled', e?.code ?? '', e?.message ?? 'unknown error');
      return json({ error: { code: 'internal', message: 'Something went wrong. Please try again.' } }, 500);
    }
  };
}

export async function parseBody<T>(req: Request, schema: { safeParse(v: unknown): { success: true; data: T } | { success: false } }): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, 'invalid_json', 'Request body must be JSON.');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new HttpError(400, 'invalid_request', 'Request is missing or has invalid fields.');
  return parsed.data;
}

export function requireCronSecret(req: Request) {
  const expected = Deno.env.get('CRON_SECRET');
  if (!expected || req.headers.get('x-cron-secret') !== expected) throw new HttpError(401, 'unauthorized', 'Not allowed.');
}

/** Where Paystack may send the customer back to: CHECKOUT_RETURN_ORIGINS (web origin, app schemes). */
export function isAllowedReturnUrl(url: string): boolean {
  const allowed = (Deno.env.get('CHECKOUT_RETURN_ORIGINS') ?? 'http://localhost:3000,toymigo://').split(',');
  return allowed.some((origin) => url.startsWith(origin));
}

/** "+233241234567" → "+233*****4567" for logs. */
export function maskPhone(phone: string | null | undefined): string {
  return phone ? phone.slice(0, 4) + '*****' + phone.slice(-4) : '';
}
