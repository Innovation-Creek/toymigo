// pg_cron (or a Yango callback ping): fetch carrier status by ID and update deliveries.
// Callback bodies are never trusted; we always re-read from the carrier.
import { carrierAdapter } from '../_shared/carriers/index.ts';
import { handler, json, requireCronSecret } from '../_shared/http.ts';
import { adminClient } from '../_shared/supabase.ts';

Deno.serve(handler(async (req) => {
  requireCronSecret(req);
  const admin = adminClient();
  const { data: active, error } = await admin.from('deliveries')
    .select('id, carrier_code, external_id, status').eq('carrier_code', 'yango')
    .in('status', ['booked', 'picked_up', 'in_transit']).limit(100);
  if (error) throw error;

  let updated = 0;
  for (const d of active ?? []) {
    try {
      const update = await carrierAdapter(d.carrier_code).track({ id: d.id, externalId: d.external_id, status: d.status });
      if (!update || update.status === d.status) continue;
      // Advancing deliveries moves the order along via the sync_order_from_delivery trigger.
      await admin.from('deliveries').update({
        status: update.status, ...(update.courierName ? { courier_name: update.courierName } : {}),
        ...(update.vehicle ? { vehicle: update.vehicle } : {}), ...(update.eta ? { eta: update.eta } : {}),
      }).eq('id', d.id);
      updated++;
    } catch (err) {
      console.error('track failed', d.id, err instanceof Error ? err.message : 'unknown');
    }
  }
  return json({ checked: active?.length ?? 0, updated });
}));
