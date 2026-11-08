// Queue worker: send queued notifications. Push via Expo; SMS through the Ghana gateway once
// chosen (OD-1) — until then SMS rows are marked skipped. Never log full phone numbers.
import { handler, json, maskPhone, requireCronSecret } from '../_shared/http.ts';
import { adminClient } from '../_shared/supabase.ts';

Deno.serve(handler(async (req) => {
  requireCronSecret(req);
  const admin = adminClient();
  const { data: queued, error } = await admin.from('notifications')
    .select('id, user_id, channel, title, body, data, attempts')
    .eq('status', 'queued').order('created_at').limit(100);
  if (error) throw error;

  const userIds = [...new Set((queued ?? []).map((n) => n.user_id))];
  const { data: profiles, error: pErr } = userIds.length
    ? await admin.from('profiles').select('id, expo_push_token, phone').in('id', userIds)
    : { data: [], error: null };
  if (pErr) throw pErr;

  let sent = 0;
  for (const n of queued ?? []) {
    const profile = profiles?.find((p) => p.id === n.user_id) ?? null;
    let status: 'sent' | 'failed' | 'skipped' = 'skipped';
    let errorText: string | null = null;
    try {
      if (n.channel === 'push' && profile?.expo_push_token && Deno.env.get('PUSH_MODE') === 'live') {
        const res = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: profile.expo_push_token, title: n.title, body: n.body, data: n.data }),
        });
        status = res.ok ? 'sent' : 'failed';
        if (!res.ok) errorText = `expo ${res.status}`;
      } else if (n.channel === 'sms') {
        console.log('sms not configured (OD-1); skipped for', maskPhone(profile?.phone));
      }
    } catch (err) {
      status = 'failed';
      errorText = err instanceof Error ? err.message : 'unknown';
    }
    const retry = status === 'failed' && n.attempts < 4;
    await admin.from('notifications').update({
      status: retry ? 'queued' : status, attempts: n.attempts + 1, error: errorText,
      sent_at: status === 'sent' ? new Date().toISOString() : null,
    }).eq('id', n.id);
    if (status === 'sent') sent++;
  }
  return json({ processed: queued?.length ?? 0, sent });
}));
