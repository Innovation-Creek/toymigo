import { childAgeGroups, getProfile, listOrders } from '@toymigo/api';
import { formatGHS } from '@toymigo/core';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/supabase/server';
import { AccountSettings } from './account-settings';
import { SignOut } from './sign-out';

export const metadata = { title: 'My account' };
const LABEL: Record<string, string> = {
  pending_payment: 'Awaiting payment', paid: 'Paid', packing: 'Packing', ready_for_dispatch: 'Packed',
  out_for_delivery: 'On the way', delivered: 'Delivered', payment_failed: 'Payment not completed',
  on_hold: 'Being checked', cancelled: 'Cancelled', refunded: 'Refunded', delivery_failed: 'Delivery problem',
};

export default async function AccountPage() {
  const { client, user } = await currentUser();
  if (!user) redirect('/login?next=/account');
  const [profile, orders] = await Promise.all([getProfile(client), listOrders(client)]);
  return (
    <div className="flex flex-col gap-6 pt-2">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Hi{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}</h1>
        <SignOut />
      </div>
      <section aria-labelledby="orders-h" className="flex flex-col gap-3">
        <h2 id="orders-h" className="text-xl font-semibold">My orders</h2>
        {orders.length === 0 && <p className="text-ink-muted">No orders yet. <Link href="/" className="underline">Start shopping</Link>.</p>}
        <ul className="flex flex-col gap-2">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/account/orders/${o.id}`} className="flex items-center justify-between rounded-[20px] bg-surface p-4 shadow-sm">
                <span><strong>{o.number}</strong><br /><span className="text-sm text-ink-muted">{o.order_items.length} item{o.order_items.length > 1 ? 's' : ''} · {new Date(o.created_at).toLocaleDateString('en-GH')}</span></span>
                <span className="text-right"><span className="rounded-full bg-tint-yellow px-3 py-1 text-xs font-semibold">{LABEL[o.status] ?? o.status}</span><br /><strong className="text-sm">{formatGHS(o.total_pesewas)}</strong></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <AccountSettings ages={childAgeGroups(profile?.child_age_groups ?? [])} />
    </div>
  );
}
