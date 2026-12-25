// Console (admin, MFA): send one sample update with the saved settings, to check the Meta set-up
// before customers rely on it. Works while updates are switched off.
import { WHATSAPP_UPDATES, whatsappProblem, whatsappTestRequestSchema } from '@toymigo/core';
import { handler, HttpError, json, parseBody } from '../_shared/http.ts';
import { adminClient, requireStaff } from '../_shared/supabase.ts';
import { loadWhatsappConfig, sendWhatsappUpdate } from '../_shared/whatsapp.ts';

Deno.serve(handler(async (req) => {
  await requireStaff(req, 'admin');
  const { phone } = await parseBody(req, whatsappTestRequestSchema);
  const config = await loadWhatsappConfig(adminClient());
  const kind = WHATSAPP_UPDATES.find((u) => config?.templates[u.kind])?.kind ?? '';
  const result = await sendWhatsappUpdate(config, kind, phone, 'TEST-0001');
  if (!result.ok) throw new HttpError(409, 'whatsapp_not_sent', whatsappProblem(result.code));
  return json({ ok: true });
}));
