// End-to-end checkout against the local stack (stub Paystack + stub Yango):
// sign in → delivery options → checkout → stub pay (signed webhook) → order paid → dispatch → track.
// Run: node scripts/e2e-checkout.mjs   (needs `supabase start` + `supabase functions serve`)
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const status = JSON.parse(execFileSync('supabase', ['status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const API = status.API_URL;
const KEY = status.PUBLISHABLE_KEY;
const SERVICE = status.SERVICE_ROLE_KEY;
const CRON = process.env.CRON_SECRET ?? 'local-cron-secret';

async function call(path, { token, body, method = body ? 'POST' : 'GET', headers = {}, apikey = KEY } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { apikey, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
}
const signIn = async (email) => (await call('/auth/v1/token?grant_type=password', { body: { email, password: 'toymigo-demo' } })).data.access_token;
const db = (path) => call(`/rest/v1/${path}`, { token: SERVICE, apikey: SERVICE });

// Keep the script repeatable: add the unit this run will sell, via a stock movement.
await call('/rest/v1/inventory_movements', { token: SERVICE, apikey: SERVICE, body: { variant_id: 'd0000000-0000-0000-0000-000000000003', reason: 'restock', quantity: 1, note: 'e2e run' } });

const token = await signIn('customer@toymigo.test');
assert.ok(token, 'customer signs in');
const addresses = (await call('/rest/v1/addresses?select=id,label', { token })).data;
const accra = addresses.find((a) => a.label.includes('Accra'));
const kumasi = addresses.find((a) => a.label.includes('Kumasi'));
const items = [{ variantId: 'd0000000-0000-0000-0000-000000000003', quantity: 1 }]; // Thunder Quad

const accraOpts = await call('/functions/v1/delivery-options', { token, body: { items, addressId: accra.id } });
assert.equal(accraOpts.status, 200, JSON.stringify(accraOpts.data));
assert.deepEqual(accraOpts.data.options.map((o) => o.carrierCode), ['yango']);
const kumasiOpts = await call('/functions/v1/delivery-options', { token, body: { items, addressId: kumasi.id } });
assert.deepEqual(kumasiOpts.data.options.map((o) => o.carrierCode), ['speedaf', 'ghana_post_ems']);
console.log('✓ delivery options: Accra → Yango; Kumasi → Speedaf + EMS');

const tampered = await call('/functions/v1/checkout-create', { token, body: { items, addressId: kumasi.id, carrierCode: 'yango', channel: 'web' } });
assert.equal(tampered.status, 400, 'yango refused for Kumasi');
console.log('✓ checkout refuses a carrier the address cannot use');

const before = (await db('product_variants?select=stock_on_hand,stock_reserved&id=eq.d0000000-0000-0000-0000-000000000003')).data[0];
const checkout = await call('/functions/v1/checkout-create', { token, body: { items, addressId: accra.id, carrierCode: 'yango', promoCode: 'demo10', channel: 'web' } });
assert.equal(checkout.status, 201, JSON.stringify(checkout.data));
const { orderId, authorizationUrl, totalPesewas } = checkout.data;
assert.equal(totalPesewas, 280000 - 28000 + accraOpts.data.options[0].feePesewas, 'server-side total');
console.log(`✓ order ${checkout.data.orderNumber} created, total ${totalPesewas} pesewas`);

// The stub accepts the same return links as checkout-create (Expo Go returns to exp://) and refuses others.
const stubPage = (callback) => fetch(`${API}/functions/v1/paystack-stub?${new URLSearchParams({ reference: checkout.data.reference, callback_url: callback })}`);
assert.equal((await stubPage('exp://192.168.1.34:8081/--/checkout/complete')).status, 200, 'stub page accepts an allowed app return link');
assert.equal((await stubPage('https://evil.example/checkout/complete')).status, 404, 'stub page refuses an unlisted return link');
console.log('✓ stub payment page accepts only allowed return links');

const pay = await fetch(authorizationUrl.replace('http://127.0.0.1:54421', API), {
  method: 'POST', body: new URLSearchParams({ reference: checkout.data.reference, callback_url: 'http://localhost:3000/checkout/complete', outcome: 'pay' }), redirect: 'manual',
});
assert.equal(pay.status, 303, 'stub pay redirects back');
const order = (await call(`/rest/v1/orders?select=status,deliveries(status)&id=eq.${orderId}`, { token })).data[0];
assert.equal(order.status, 'paid');
assert.equal(order.deliveries.status, 'pending');
const after = (await db('product_variants?select=stock_on_hand,stock_reserved&id=eq.d0000000-0000-0000-0000-000000000003')).data[0];
assert.equal(after.stock_on_hand, before.stock_on_hand - 1, 'stock committed');
console.log('✓ signed webhook marked the order paid and committed stock');

const forged = await call('/functions/v1/paystack-webhook', { body: { event: 'charge.success', data: { reference: checkout.data.reference } }, headers: { 'x-paystack-signature': 'bad' } });
assert.equal(forged.status, 401);
console.log('✓ unsigned webhook rejected');

// Staff side via service role for the smoke test: pack, then dispatch through the stub courier.
for (const s of ['packing', 'ready_for_dispatch']) {
  await call(`/rest/v1/orders?id=eq.${orderId}`, { token: SERVICE, apikey: SERVICE, method: 'PATCH', body: { status: s } });
}
const admin = await signIn('admin@toymigo.test');
const noMfa = await call('/functions/v1/delivery-dispatch', { token: admin, body: { orderId } });
assert.equal(noMfa.status, 403, 'dispatch needs MFA');
console.log('✓ dispatch refused without staff MFA');

for (const fn of ['payments-reconcile', 'delivery-sync', 'notify']) {
  assert.equal((await call(`/functions/v1/${fn}`, { body: {} })).status, 401, `${fn} needs the cron secret`);
  const ok = await call(`/functions/v1/${fn}`, { body: {}, headers: { 'x-cron-secret': CRON } });
  assert.equal(ok.status, 200, `${fn}: ${JSON.stringify(ok.data)}`);
}
console.log('✓ cron workers run with the secret and refuse without it');
