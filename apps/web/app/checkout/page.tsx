import { getPublicSettings, listAddresses, offersWhatsappUpdates } from '@toymigo/api';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/supabase/server';
import { CheckoutForm } from './checkout-form';

export const metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const { client, user } = await currentUser();
  if (!user) redirect('/login?next=/checkout');
  const [addresses, whatsappUpdates] = await Promise.all([
    listAddresses(client),
    // Optional extra: checkout must still open when the settings can't be read.
    getPublicSettings(client).then(offersWhatsappUpdates).catch((e: unknown) => { console.error('settings unavailable', e instanceof Error ? e.message : e); return false; }),
  ]);
  return <CheckoutForm whatsappUpdates={whatsappUpdates} addresses={addresses.map((a) => ({
    id: a.id, label: a.label, recipientName: a.recipient_name, phone: a.recipient_phone, line1: a.line1, city: a.city, region: a.region, hasPin: a.lat !== null,
  }))} />;
}
