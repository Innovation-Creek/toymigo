// Checkout load test (Phase 3 gate): many customers asking for delivery options and creating
// orders at once. Reports p50/p95 latency and error rates; exits 1 if the targets are missed.
// Local:   node scripts/load-checkout.mjs            (needs `supabase start` + `pnpm functions`)
// Staging: LOAD_API_URL=… LOAD_KEY=<publishable key> LOAD_EMAIL=… LOAD_PASSWORD=… node scripts/load-checkout.mjs
// Never point it at production: every checkout creates a pending order and reserves stock (held 30 min).
// Give the staging variant plenty of stock first, or most checkouts only measure the sold-out path.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const local = () => JSON.parse(execFileSync('supabase', ['status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
const env = process.env;
const status = env.LOAD_API_URL ? {} : local();
const API = env.LOAD_API_URL ?? status.API_URL;
const KEY = env.LOAD_KEY ?? status.PUBLISHABLE_KEY;
const EMAIL = env.LOAD_EMAIL ?? 'customer@toymigo.test';
const PASSWORD = env.LOAD_PASSWORD ?? 'toymigo-demo'; // local seed only
const USERS = Number(env.LOAD_USERS ?? 20);
const SECONDS = Number(env.LOAD_SECONDS ?? 30);
const TARGET_P95_MS = Number(env.LOAD_P95_MS ?? 2000);
const TARGET_ERROR_RATE = 0.01;
// Production URLs (https://<ref>.supabase.co) don't say "prod", so name the target explicitly.
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(API);
if (!LOCAL && env.LOAD_ALLOW_HOST !== new URL(API).host) {
  throw new Error(`Refusing to load-test ${API}: set LOAD_ALLOW_HOST to its host to confirm it is staging.`);
}

/** Nearest-rank percentile of a sorted list. */
export function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))];
}
assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95), 10);
assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 50), 5);
assert.equal(percentile([], 95), 0);

async function call(path, token, body) {
  const started = performance.now();
  try {
    const res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    return { status: res.status, data, ms: performance.now() - started };
  } catch {
    return { status: 0, data: null, ms: performance.now() - started };
  }
}

const auth = await call('/auth/v1/token?grant_type=password', null, { email: EMAIL, password: PASSWORD });
assert.equal(auth.status, 200, 'test customer signs in');
const token = auth.data.access_token;
const addresses = await (await fetch(`${API}/rest/v1/addresses?select=id`, { headers: { apikey: KEY, Authorization: `Bearer ${token}` } })).json();
assert.ok(addresses.length > 0, 'test customer has an address');
const variants = await (await fetch(`${API}/rest/v1/product_variants?select=id,stock_on_hand,stock_reserved&order=stock_on_hand.desc&limit=1`, { headers: { apikey: KEY } })).json();
assert.ok(variants.length > 0, 'a published variant exists');
const items = [{ variantId: variants[0].id, quantity: 1 }];
const addressId = addresses[0].id;

const results = { options: [], checkout: [] };
const deadline = Date.now() + SECONDS * 1000;
async function customer() {
  while (Date.now() < deadline) {
    const opts = await call('/functions/v1/delivery-options', token, { items, addressId });
    results.options.push(opts);
    const carrierCode = opts.data?.options?.[0]?.carrierCode;
    if (!carrierCode) continue;
    results.checkout.push(await call('/functions/v1/checkout-create', token, { items, addressId, carrierCode, channel: 'web' }));
  }
}
console.log(`Load: ${USERS} customers for ${SECONDS}s against ${API}`);
await Promise.all(Array.from({ length: USERS }, customer));

let failed = false;
for (const [name, list] of Object.entries(results)) {
  const ms = list.map((r) => r.ms).sort((a, b) => a - b);
  // Running out of stock (409) is the shop working correctly, not an error.
  const errors = list.filter((r) => r.status !== 200 && r.status !== 201 && r.status !== 409).length;
  const soldOut = list.filter((r) => r.status === 409).length;
  const rate = list.length ? errors / list.length : 1;
  const p95 = percentile(ms, 95);
  const ok = p95 <= TARGET_P95_MS && rate <= TARGET_ERROR_RATE;
  failed ||= !ok;
  console.log(`${ok ? '✓' : '✗'} ${name}: ${list.length} calls, p50 ${percentile(ms, 50).toFixed(0)} ms, p95 ${p95.toFixed(0)} ms, errors ${(rate * 100).toFixed(1)}%${soldOut ? `, sold out ${soldOut}` : ''}`);
}
console.log(`Targets: p95 ≤ ${TARGET_P95_MS} ms, errors ≤ ${TARGET_ERROR_RATE * 100}%.`);
process.exit(failed ? 1 : 0);
