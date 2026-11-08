import { getOrder } from '@toymigo/api';
import { notFound, redirect } from 'next/navigation';
import { z } from 'zod';
import { OrderLive } from '@/components/order-live';
import { currentUser } from '@/lib/supabase/server';

export const metadata = { title: 'Track order' };

export default async function OrderPage({ params }: PageProps<'/account/orders/[id]'>) {
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const { client, user } = await currentUser();
  if (!user) redirect(`/login?next=/account/orders/${id.data}`);
  const order = await getOrder(client, id.data); // RLS: only the owner (or staff) sees it
  if (!order) notFound();
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 pt-2">
      <h1 className="text-3xl font-semibold">Track order</h1>
      <OrderLive orderId={order.id} initial={order} />
    </div>
  );
}
