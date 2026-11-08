// pg_cron every 10 minutes: catch lost webhooks and free stock held by unpaid orders.
import { handler, json, requireCronSecret } from '../_shared/http.ts';
import { verifyTransaction } from '../_shared/paystack.ts';
import { adminClient } from '../_shared/supabase.ts';

Deno.serve(handler(async (req) => {
  requireCronSecret(req);
  const admin = adminClient();
  const cutoff = new Date(Date.now() - 10 * 60_000).toISOString();
  const { data: pending, error } = await admin.from('payments')
    .select('reference, order_id, orders!inner(status)')
    .eq('status', 'initialized').in('orders.status', ['pending_payment', 'payment_failed']).lt('created_at', cutoff).limit(50);
  if (error) throw error;

  let paid = 0;
  for (const p of pending ?? []) {
    try {
      const tx = await verifyTransaction(p.reference);
      if (tx.status === 'success') {
        await admin.rpc('mark_order_paid', {
          p_order_id: p.order_id, p_reference: tx.reference, p_amount_pesewas: tx.amountPesewas,
          p_currency: tx.currency, p_channel: tx.channel, p_raw: { verified: true, via: 'reconcile' },
        });
        paid++;
      } else if (['failed', 'abandoned', 'reversed'].includes(tx.status)) {
        await admin.from('payments').update({ status: tx.status }).eq('reference', p.reference);
      }
    } catch (err) {
      console.error('reconcile failed for a payment', err instanceof Error ? err.message : 'unknown');
    }
  }
  const { data: released, error: relErr } = await admin.rpc('release_expired_reservations');
  if (relErr) throw relErr;
  return json({ checked: pending?.length ?? 0, paid, released });
}));
