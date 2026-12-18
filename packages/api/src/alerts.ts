// Price-drop and back-in-stock alerts: one-shot, removed when the trigger sends the notification.
import { must, ok, type Client } from './client.ts';

export type AlertKind = 'price_drop' | 'back_in_stock';

async function userId(client: Client): Promise<string> {
  const { data } = await client.auth.getUser();
  if (!data.user) throw new Error('Sign in to set alerts.');
  return data.user.id;
}

/** The customer's alerts on a product that have not fired yet. */
export async function listProductAlerts(client: Client, productId: string): Promise<AlertKind[]> {
  const rows = must(await client.from('product_alerts').select('kind').eq('product_id', productId));
  return rows.map((r) => r.kind);
}

export async function setProductAlert(client: Client, productId: string, kind: AlertKind, on: boolean): Promise<void> {
  const user = await userId(client);
  if (on) {
    const { error } = await client.from('product_alerts').insert({ user_id: user, product_id: productId, kind });
    if (error && error.code !== '23505') throw new Error(error.message); // 23505: already on
    return;
  }
  ok(await client.from('product_alerts').delete().eq('product_id', productId).eq('kind', kind).eq('user_id', user));
}
