import { GHANA_REGIONS } from '@toymigo/core';
import { z } from 'zod';
import { maybe, must, ok, type Client } from './client.ts';

export const addressInputSchema = z.object({
  label: z.string().trim().max(40).optional(),
  recipientName: z.string().trim().min(1).max(120),
  recipientPhone: z.string().trim().regex(/^\+[1-9][0-9]{7,14}$/, 'Use the format +233241234567'),
  line1: z.string().trim().min(1).max(200),
  landmark: z.string().trim().max(200).optional(),
  city: z.string().trim().min(1).max(80),
  region: z.enum(GHANA_REGIONS),
  ghanapostGps: z.string().trim().toUpperCase().regex(/^[A-Z]{2}-?[0-9]{3,4}-?[0-9]{3,4}$/, 'Looks like GA-123-4567').optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
export type AddressInput = z.infer<typeof addressInputSchema>;

/** "024 123 4567" or "0241234567" → "+233241234567"; leaves E.164 alone. */
export function toE164Ghana(input: string): string {
  const digits = input.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('233')) return `+${digits}`;
  if (digits.startsWith('0')) return `+233${digits.slice(1)}`;
  return `+233${digits}`;
}

async function uid(client: Client): Promise<string> {
  const { data } = await client.auth.getUser();
  if (!data.user) throw new Error('Not signed in');
  return data.user.id;
}

export async function listAddresses(client: Client) {
  return must(await client.from('addresses')
    .select('id, label, recipient_name, recipient_phone, line1, landmark, city, region, ghanapost_gps, lat, lng, is_default')
    .is('archived_at', null).order('is_default', { ascending: false }).order('created_at'));
}

export async function createAddress(client: Client, input: AddressInput) {
  const a = addressInputSchema.parse(input);
  return must(await client.from('addresses').insert({
    user_id: await uid(client), label: a.label ?? null, recipient_name: a.recipientName, recipient_phone: a.recipientPhone,
    line1: a.line1, landmark: a.landmark ?? null, city: a.city, region: a.region, ghanapost_gps: a.ghanapostGps ?? null,
    lat: a.lat ?? null, lng: a.lng ?? null,
  }).select('id').single());
}

export async function getProfile(client: Client) {
  return maybe(await client.from('profiles')
    .select('id, full_name, phone, email, marketing_opt_in, city, child_age_groups, created_at').eq('id', await uid(client)).maybeSingle());
}

/** Age ranges a parent can pick for suggestions (docs/security.md: ranges only, never birthdays). */
export const CHILD_AGE_GROUPS = ['1-2', '3-5', '6-8', '9+'] as const;
export type ChildAgeGroup = (typeof CHILD_AGE_GROUPS)[number];
export const CHILD_AGE_LABELS: Record<ChildAgeGroup, string> = { '1-2': '1–2 yrs', '3-5': '3–5 yrs', '6-8': '6–8 yrs', '9+': '9+ yrs' };
/** Keeps only the known groups from a stored profile value. */
export const childAgeGroups = (stored: readonly string[]): ChildAgeGroup[] =>
  CHILD_AGE_GROUPS.filter((g) => stored.includes(g));

export interface ProfileInput {
  fullName?: string; phone?: string; email?: string; city?: string;
  marketingOptIn?: boolean; childAgeGroups?: ChildAgeGroup[];
}
const optionalText = (max: number) => z.string().trim().max(max).transform((v) => v || null);
const profileInputSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  phone: z.string().regex(/^\+[1-9][0-9]{7,14}$/).optional(),
  email: z.union([z.literal(''), z.email().max(254)]).transform((v) => v || null).optional(),
  city: optionalText(80).optional(),
  marketingOptIn: z.boolean().optional(),
  childAgeGroups: z.array(z.enum(CHILD_AGE_GROUPS)).max(4)
    .transform((gs) => CHILD_AGE_GROUPS.filter((g) => gs.includes(g))).optional(),
});

/** Validates profile edits and maps them to columns; only the fields given are changed. */
export function profilePatch(input: ProfileInput) {
  const p = profileInputSchema.parse(input);
  return {
    ...(p.fullName !== undefined ? { full_name: p.fullName } : {}),
    ...(p.phone !== undefined ? { phone: p.phone } : {}),
    ...(p.email !== undefined ? { email: p.email } : {}),
    ...(p.city !== undefined ? { city: p.city } : {}),
    ...(p.marketingOptIn !== undefined ? { marketing_opt_in: p.marketingOptIn } : {}),
    ...(p.childAgeGroups !== undefined ? { child_age_groups: p.childAgeGroups } : {}),
  };
}

export async function updateProfile(client: Client, input: ProfileInput) {
  ok(await client.from('profiles').update(profilePatch(input)).eq('id', await uid(client)));
}

const ORDER_FIELDS = `id, number, status, created_at, paid_at, subtotal_pesewas, discount_pesewas, delivery_fee_pesewas,
  total_pesewas, carrier_code, shipping_address, payment_method, reservation_expires_at,
  order_items(product_name, sku, colour, unit_price_pesewas, quantity, line_total_pesewas, product_id, variant_id,
    products(specs, product_media(storage_path, alt, sort_order))),
  payments(reference, channel, status),
  deliveries(status, waybill_number, tracking_url, courier_name, courier_phone, vehicle, eta),
  order_events(to_status, created_at)` as const;

export async function listOrders(client: Client) {
  return must(await client.from('orders').select(ORDER_FIELDS).order('created_at', { ascending: false }).limit(50));
}

export async function getOrder(client: Client, id: string) {
  return maybe(await client.from('orders').select(ORDER_FIELDS).eq('id', id).maybeSingle());
}
export type Order = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

export async function listWishlist(client: Client) {
  return must(await client.from('wishlists').select('product_id').order('created_at', { ascending: false })).map((w) => w.product_id);
}
export async function setWishlisted(client: Client, productId: string, saved: boolean) {
  if (saved) {
    ok(await client.from('wishlists').upsert({ user_id: await uid(client), product_id: productId }, { onConflict: 'user_id,product_id', ignoreDuplicates: true }));
  } else {
    ok(await client.from('wishlists').delete().eq('product_id', productId));
  }
}

export async function listNotifications(client: Client) {
  return must(await client.from('notifications').select('id, kind, title, body, data, created_at, read_at')
    .order('created_at', { ascending: false }).limit(50));
}
export async function markAllNotificationsRead(client: Client) {
  ok(await client.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null));
}
