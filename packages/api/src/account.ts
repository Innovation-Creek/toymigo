import { GHANA_REGIONS } from '@toymigo/core';
import { z } from 'zod';
import { maybe, must, type Client } from './client.ts';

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
  return maybe(await client.from('profiles').select('id, full_name, phone, email, marketing_opt_in').eq('id', await uid(client)).maybeSingle());
}

export async function updateProfile(client: Client, input: { fullName?: string; phone?: string; marketingOptIn?: boolean }) {
  must(await client.from('profiles').update({
    ...(input.fullName !== undefined ? { full_name: input.fullName } : {}),
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.marketingOptIn !== undefined ? { marketing_opt_in: input.marketingOptIn } : {}),
  }).eq('id', await uid(client)));
}

const ORDER_FIELDS = `id, number, status, created_at, paid_at, subtotal_pesewas, discount_pesewas, delivery_fee_pesewas,
  total_pesewas, carrier_code, shipping_address,
  order_items(product_name, sku, colour, unit_price_pesewas, quantity, line_total_pesewas, product_id),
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
    must(await client.from('wishlists').upsert({ user_id: await uid(client), product_id: productId }, { onConflict: 'user_id,product_id', ignoreDuplicates: true }));
  } else {
    must(await client.from('wishlists').delete().eq('product_id', productId));
  }
}

export async function listNotifications(client: Client) {
  return must(await client.from('notifications').select('id, kind, title, body, data, created_at, read_at')
    .order('created_at', { ascending: false }).limit(50));
}
export async function markAllNotificationsRead(client: Client) {
  must(await client.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null));
}
