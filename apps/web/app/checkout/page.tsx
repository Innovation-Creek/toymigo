import { listAddresses } from '@toymigo/api';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/supabase/server';
import { CheckoutForm } from './checkout-form';

export const metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const { client, user } = await currentUser();
  if (!user) redirect('/login?next=/checkout');
  const addresses = await listAddresses(client);
  return <CheckoutForm addresses={addresses.map((a) => ({
    id: a.id, label: a.label, recipientName: a.recipient_name, line1: a.line1, city: a.city, region: a.region, hasPin: a.lat !== null,
  }))} />;
}
