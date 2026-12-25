// Paystack → us. The only path that marks an online order paid (CLAUDE.md rule 3):
// signature → idempotency record → re-verify with Paystack → mark_order_paid.
import { handler, json } from '../_shared/http.ts';
import { signatureValid, verifyTransaction } from '../_shared/paystack.ts';
import { adminClient } from '../_shared/supabase.ts';

Deno.serve(handler(async (req) => {
  const raw = await req.text();
  if (!(await signatureValid(raw, req.headers.get('x-paystack-signature')))) {
    return json({ error: { code: 'invalid_signature', message: 'Invalid signature.' } }, 401);
  }
  const event = JSON.parse(raw) as { event: string; data: { id?: number; reference?: string } };
  const eventId = `${event.event}:${event.data.id ?? event.data.reference}`;
  const admin = adminClient();

  // Keep only the fields we need; the full payload holds customer data.
  const payload = { event: event.event, reference: event.data.reference ?? null, id: event.data.id ?? null };
  const { data: existing } = await admin.from('webhook_events').select('id, processed_at')
    .eq('provider', 'paystack').eq('event_id', eventId).maybeSingle();
  if (existing?.processed_at) return json({ ok: true, duplicate: true });
  const eventRowId = existing?.id ?? (await admin.from('webhook_events')
    .insert({ provider: 'paystack', event_id: eventId, payload }).select('id').single()).data?.id;
  if (!eventRowId) {
    // Same event arrived concurrently; let Paystack retry once the first copy is done.
    return json({ error: { code: 'in_progress', message: 'Retry later.' } }, 500);
  }

  try {
    if (event.event === 'charge.success' && event.data.reference) {
      const tx = await verifyTransaction(event.data.reference);
      const { data: payment, error } = await admin.from('payments').select('order_id').eq('reference', tx.reference).single();
      if (error || !payment) throw new Error('unknown payment reference');
      if (tx.status === 'success') {
        const { data: result, error: rpcErr } = await admin.rpc('mark_order_paid', {
          p_order_id: payment.order_id, p_reference: tx.reference, p_amount_pesewas: tx.amountPesewas,
          p_currency: tx.currency, p_channel: tx.channel, p_raw: { verified: true, channel: tx.channel },
        });
        if (rpcErr) throw rpcErr;
        if (result === 'on_hold' || result === 'needs_refund') console.warn('order needs staff attention', payment.order_id, result);
      }
    }
    await admin.from('webhook_events').update({ processed_at: new Date().toISOString(), error: null }).eq('id', eventRowId);
    return json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    await admin.from('webhook_events').update({ error: message }).eq('id', eventRowId);
    console.error('paystack webhook failed', eventId, message);
    return json({ error: { code: 'processing_failed', message: 'Will retry.' } }, 500); // Paystack retries
  }
}));
