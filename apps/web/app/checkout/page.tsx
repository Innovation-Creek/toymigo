import { getPublicSettings, listAddresses, offersWhatsappUpdates } from '@toymigo/api';
import { offlinePaymentsFrom, paystackFrom } from '@toymigo/core';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/supabase/server';
import { CheckoutForm } from './checkout-form';

export const metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const { client, user } = await currentUser();
  if (!user) redirect('/login?next=/checkout');
  const [addresses, settings] = await Promise.all([
    listAddresses(client),
    // Optional extras: checkout must still open when the settings can't be read.
    getPublicSettings(client).catch((e: unknown) => { console.error('settings unavailable', e instanceof Error ? e.message : e); return {}; }),
  ]);
  return <CheckoutForm whatsappUpdates={offersWhatsappUpdates(settings)} offline={offlinePaymentsFrom(settings)} paystack={paystackFrom(settings)} addresses={addresses.map((a) => ({
    id: a.id, label: a.label, recipientName: a.recipient_name, phone: a.recipient_phone, line1: a.line1, city: a.city, region: a.region, hasPin: a.lat !== null,
  }))} />;
}
