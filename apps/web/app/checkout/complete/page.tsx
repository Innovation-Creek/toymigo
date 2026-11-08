import Link from 'next/link';
import { z } from 'zod';
import { OrderLive } from '@/components/order-live';

export const metadata = { title: 'Order status' };

export default async function CompletePage({ searchParams }: PageProps<'/checkout/complete'>) {
  const parsed = z.guid().safeParse((await searchParams).order);
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 pt-4">
      <h1 className="text-3xl font-semibold text-brand-blue">Thank you!</h1>
      {parsed.success ? <OrderLive orderId={parsed.data} /> : <p>We could not find that order. <Link href="/account" className="underline">See your orders</Link>.</p>}
    </div>
  );
}
