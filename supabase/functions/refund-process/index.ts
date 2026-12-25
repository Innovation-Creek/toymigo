// Sends approved refunds to Paystack and settles ones in flight. Called by the console right
// after approval (staff JWT, support + MFA) and by pg_cron each minute (x-cron-secret).
// Offline payments (AD-27) are skipped: an Admin sends the money back and records it.
import { handler, json, requireCronSecret } from '../_shared/http.ts';
import { createRefund, fetchRefund, PaystackRejected } from '../_shared/paystack.ts';
import { adminClient, requireStaff } from '../_shared/supabase.ts';

Deno.serve(handler(async (req) => {
  if (req.headers.has('x-cron-secret')) requireCronSecret(req);
  else await requireStaff(req, 'support');
  const admin = adminClient();

  const { data: approved, error } = await admin.from('refunds')
    .select('id, amount_pesewas, payments(reference), orders!inner(payment_method)').eq('status', 'approved')
    .eq('orders.payment_method', 'paystack').order('created_at').limit(20);
  if (error) throw error;

  let sent = 0;
  for (const r of approved ?? []) {
    // Claim it first so an overlapping run cannot send the same refund twice.
    const { data: claimed } = await admin.from('refunds').update({ status: 'processing' })
      .eq('id', r.id).eq('status', 'approved').select('id');
    if (!claimed?.length) continue;
    const payment = Array.isArray(r.payments) ? r.payments[0] : r.payments;
    let result: Awaited<ReturnType<typeof createRefund>>;
    try {
      if (!payment?.reference) throw new PaystackRejected('refund has no payment reference');
      result = await createRefund(payment.reference, r.amount_pesewas);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown';
      if (err instanceof PaystackRejected) {
        // Nothing was sent: staff see "failed" and can request again (failed refunds free the amount).
        console.error('refund rejected', r.id, message);
        await admin.from('refunds').update({ status: 'failed' }).eq('id', r.id);
      } else {
        // Unknown outcome (timeout, bad response): leave it processing for staff to check in Paystack.
        console.error('refund outcome unknown; check the Paystack dashboard', r.id, message);
      }
      continue;
    }
    // Sent: never mark it failed from here on, or the money could go out twice.
    const { error: upErr } = await admin.from('refunds').update({ status: result.state, provider_refund_id: result.id }).eq('id', r.id);
    if (upErr) console.error('refund sent but not recorded; stays processing', r.id, result.id, upErr.message);
    sent++;
  }

  const { data: inFlight, error: flightErr } = await admin.from('refunds')
    .select('id, provider_refund_id').eq('status', 'processing').not('provider_refund_id', 'is', null).limit(50);
  if (flightErr) throw flightErr;
  let settled = 0;
  for (const r of inFlight ?? []) {
    if (!r.provider_refund_id) continue; // filtered out by the query; narrows the type
    try {
      const state = await fetchRefund(r.provider_refund_id);
      if (state === 'processing') continue;
      await admin.from('refunds').update({ status: state }).eq('id', r.id);
      settled++;
    } catch (err) {
      console.error('refund lookup failed', r.id, err instanceof Error ? err.message : 'unknown');
    }
  }
  return json({ sent, settled });
}));
