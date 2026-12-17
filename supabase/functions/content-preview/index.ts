// Storefront preview: a console-signed token in, the draft it names out. The token is the only
// credential, so it is short-lived and HMAC-signed with PREVIEW_SECRET (shared with the console).
import { previewRequestSchema, verifyPreviewToken } from '@toymigo/core';
import { handler, HttpError, json, parseBody } from '../_shared/http.ts';
import { adminClient } from '../_shared/supabase.ts';

Deno.serve(handler(async (req) => {
  const secret = Deno.env.get('PREVIEW_SECRET');
  if (!secret) throw new Error('PREVIEW_SECRET is not set');
  const { token } = await parseBody(req, previewRequestSchema);
  const target = await verifyPreviewToken(secret, token, new Date());
  if (!target) throw new HttpError(401, 'invalid_token', 'This preview link has expired. Open a new one from the console.');
  const { data, error } = await adminClient().from('pages')
    .select('slug, title, blocks, seo_description, status, updated_at').eq('id', target.id).maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'not_found', 'That page no longer exists.');
  return json({ page: data });
}));
