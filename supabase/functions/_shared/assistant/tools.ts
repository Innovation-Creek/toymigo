// The assistant's tools. All read-only: catalogue and content through the public (anon) client, so RLS
// shows only published items; orders through the caller's own client, so RLS shows only their orders.
import type { SupabaseClient } from '@supabase/supabase-js';
import { CARRIER_LABELS, GHANA_REGIONS, docToMarkdown, formatGHS, type CarrierCode } from '@toymigo/core';
import { z } from 'zod';
import type { ToolSpec } from './providers.ts';

export interface ToolContext {
  publicDb: SupabaseClient;
  /** The signed-in customer's client and id, or null for a visitor. */
  userDb: SupabaseClient | null;
  userId: string | null;
  siteUrl: string;
}

// Fixed order and content: the tool list is part of the cached prompt prefix.
export const TOOLS: ToolSpec[] = [
  {
    name: 'search_products',
    description: 'Search the ToyMigo catalogue. Returns up to 8 ride-ons with price, stock, age range and link. Call with no arguments to list popular ones.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Words from the product name or model, e.g. "quad" or "jeep"' },
        child_age_years: { type: 'number', description: 'Only ride-ons that suit a child of this age' },
        max_price_ghs: { type: 'number', description: 'Highest price in Ghana cedis' },
      },
    },
  },
  {
    name: 'get_product',
    description: 'Full details of one ride-on: description, features, age and weight limits, battery, colours with price and stock, approved reviews.',
    parameters: { type: 'object', properties: { slug: { type: 'string', description: 'The product slug from search_products' } }, required: ['slug'] },
  },
  {
    name: 'delivery_fees',
    description: 'Speedaf and EMS delivery fees and times to a Ghana region, by parcel weight. Inside the Accra zone Yango delivers the same day at a live price shown at checkout.',
    parameters: { type: 'object', properties: { region: { type: 'string', enum: [...GHANA_REGIONS] } }, required: ['region'] },
  },
  {
    name: 'my_orders',
    description: "The signed-in customer's 5 most recent orders: number, status, total, courier and tracking.",
    parameters: { type: 'object', properties: {} },
  },
];

const searchInput = z.object({
  query: z.string().max(60).optional(),
  child_age_years: z.number().min(0).max(18).optional(),
  max_price_ghs: z.number().positive().max(1_000_000).optional(),
});
const productInput = z.object({ slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120) });
const regionInput = z.object({ region: z.enum(GHANA_REGIONS) });

type Variant = { colour: string | null; price_pesewas: number; stock_on_hand: number; stock_reserved: number; archived_at?: string | null };
const available = (v: Variant) => Math.max(0, v.stock_on_hand - v.stock_reserved);
const ages = (min: number | null, max: number | null) =>
  min === null && max === null ? 'not stated' : `${min === null ? 'any' : Math.floor(min / 12)} to ${max === null ? 'any' : Math.floor(max / 12)} years`;

async function searchProducts(ctx: ToolContext, raw: unknown) {
  const input = searchInput.parse(raw);
  let q = ctx.publicDb.from('products')
    .select('slug, name, featured, age_min_months, age_max_months, max_rider_weight_kg, product_variants(colour, price_pesewas, stock_on_hand, stock_reserved, archived_at)');
  const term = input.query?.replace(/[%_,()]/g, ' ').trim();
  if (term) q = q.or(`name.ilike.%${term}%,specs->>model.ilike.%${term}%`);
  if (input.child_age_years !== undefined) {
    const months = Math.round(input.child_age_years * 12);
    q = q.or(`age_min_months.lte.${months},age_min_months.is.null`).or(`age_max_months.gte.${months},age_max_months.is.null`);
  }
  const { data, error } = await q.order('featured', { ascending: false }).order('name').limit(30);
  if (error) throw new Error(error.message);
  const maxPesewas = input.max_price_ghs === undefined ? Infinity : Math.round(input.max_price_ghs * 100);
  const products = (data ?? []).flatMap((p) => {
    const variants = (p.product_variants as Variant[]).filter((v) => !v.archived_at);
    const prices = variants.map((v) => v.price_pesewas);
    if (prices.length === 0 || Math.min(...prices) > maxPesewas) return [];
    return [{
      name: p.name, slug: p.slug, link: `${ctx.siteUrl}/products/${p.slug}`,
      price: Math.min(...prices) === Math.max(...prices) ? formatGHS(Math.min(...prices)) : `from ${formatGHS(Math.min(...prices))}`,
      in_stock: variants.some((v) => available(v) > 0),
      ages: ages(p.age_min_months, p.age_max_months), max_rider_weight_kg: p.max_rider_weight_kg,
    }];
  }).slice(0, 8);
  return products.length ? { products } : { products: [], note: 'Nothing matched. Try fewer words or no filters.' };
}

async function getProduct(ctx: ToolContext, raw: unknown) {
  const { slug } = productInput.parse(raw);
  const { data: p, error } = await ctx.publicDb.from('products')
    .select(`name, slug, description, specs, age_min_months, age_max_months, max_rider_weight_kg, battery_voltage, charge_time_hours,
      assembly_required, safety_notes, product_variants(colour, price_pesewas, stock_on_hand, stock_reserved, archived_at), reviews(rating, body, status)`)
    .eq('slug', slug).maybeSingle();
  if (error) throw new Error(error.message);
  if (!p) return { error: 'No published product has that slug. Use search_products first.' };
  return {
    name: p.name, link: `${ctx.siteUrl}/products/${p.slug}`, description: docToMarkdown(p.description), specs: p.specs,
    ages: ages(p.age_min_months, p.age_max_months), max_rider_weight_kg: p.max_rider_weight_kg,
    battery_volts: p.battery_voltage, charge_time_hours: p.charge_time_hours, assembly_required: p.assembly_required, safety_notes: p.safety_notes,
    colours: (p.product_variants as Variant[]).filter((v) => !v.archived_at)
      .map((v) => ({ colour: v.colour ?? 'standard', price: formatGHS(v.price_pesewas), in_stock: available(v) > 0 })),
    reviews: (p.reviews as { rating: number; body: string | null; status: string }[])
      .filter((r) => r.status === 'approved').slice(0, 5).map((r) => ({ rating: r.rating, comment: r.body })),
  };
}

async function deliveryFees(ctx: ToolContext, raw: unknown) {
  const { region } = regionInput.parse(raw);
  const { data, error } = await ctx.publicDb.from('carrier_rates')
    .select('carrier_code, min_weight_g, max_weight_g, fee_pesewas, est_days_min, est_days_max')
    .eq('region', region).order('carrier_code').order('min_weight_g');
  if (error) throw new Error(error.message);
  return {
    region,
    accra_note: region === 'Greater Accra' ? 'Addresses inside the Accra zone get same-day Yango delivery, priced live at checkout; the rest of the region uses these rates.' : undefined,
    rates: (data ?? []).map((r) => ({
      courier: CARRIER_LABELS[r.carrier_code as CarrierCode] ?? r.carrier_code,
      parcel_weight: `${r.min_weight_g / 1000} to ${r.max_weight_g / 1000} kg`,
      fee: formatGHS(r.fee_pesewas), working_days: `${r.est_days_min} to ${r.est_days_max}`,
    })),
  };
}

async function myOrders(ctx: ToolContext) {
  if (!ctx.userDb || !ctx.userId) return { error: 'not_signed_in' };
  const { data, error } = await ctx.userDb.from('orders')
    .select('id, number, status, total_pesewas, carrier_code, created_at, deliveries(status, eta, tracking_url, waybill_number)')
    // RLS also lets support and fulfilment staff read every order; this tool is only ever about the caller's.
    .eq('user_id', ctx.userId).order('created_at', { ascending: false }).limit(5);
  if (error) throw new Error(error.message);
  return {
    orders: (data ?? []).map((o) => ({
      number: o.number, status: o.status.replaceAll('_', ' '), total: formatGHS(o.total_pesewas),
      courier: CARRIER_LABELS[o.carrier_code as CarrierCode] ?? o.carrier_code, placed: o.created_at.slice(0, 10),
      // One delivery per order (unique order_id), so PostgREST returns an object or null.
      delivery: o.deliveries ?? null,
      link: `${ctx.siteUrl}/account/orders/${o.id}`,
    })),
  };
}

/** Runs one tool call. Bad input or an unknown tool goes back to the model as an error it can recover from. */
export async function runTool(ctx: ToolContext, name: string, input: unknown): Promise<{ content: string; isError: boolean }> {
  try {
    const result = name === 'search_products' ? await searchProducts(ctx, input)
      : name === 'get_product' ? await getProduct(ctx, input)
      : name === 'delivery_fees' ? await deliveryFees(ctx, input)
      : name === 'my_orders' ? await myOrders(ctx)
      : { error: `Unknown tool ${name}` };
    return { content: JSON.stringify(result), isError: 'error' in result };
  } catch (err) {
    if (err instanceof z.ZodError) return { content: JSON.stringify({ error: 'Invalid arguments', issues: err.issues.map((i) => i.message) }), isError: true };
    console.error('assistant tool failed', name, err instanceof Error ? err.message : 'unknown');
    return { content: JSON.stringify({ error: 'Lookup failed. Tell the customer you could not check this right now.' }), isError: true };
  }
}
