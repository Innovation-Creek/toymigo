import Link from 'next/link';
import { z } from 'zod';
import { ActionForm } from '@/components/action-form';
import { CATALOGUE_NAV, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { moderateReview } from '../actions';

export const metadata = { title: 'Reviews' };

const TABS = { pending: 'Waiting', approved: 'Approved', rejected: 'Rejected' } as const;

export default async function Reviews({ searchParams }: PageProps<'/catalogue/reviews'>) {
  const { client, user, roles } = await requireStaff('catalogue_manager');
  const tab = z.enum(['pending', 'approved', 'rejected']).catch('pending').parse((await searchParams).status);
  const { data: reviews, error } = await client.from('reviews')
    .select('id, rating, body, created_at, products(id, name)').eq('status', tab).order('created_at', { ascending: tab === 'pending' }).limit(100);
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Catalogue</h1>
      <SubNav items={CATALOGUE_NAV} current="/catalogue/reviews" />
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Reviews</h2>
        <p className="text-sm text-ink-subtle">Only customers who bought a ride-on can review it. Approved reviews show on the website and in the app.</p>
        <nav aria-label="Review status" className="flex gap-2">
          {Object.entries(TABS).map(([key, label]) => (
            <Link key={key} href={`/catalogue/reviews?status=${key}`} aria-current={key === tab ? 'page' : undefined}
              className={`rounded-full px-3 py-1 text-sm font-semibold ${key === tab ? 'bg-brand-blue text-white' : 'bg-cream'}`}>{label}</Link>
          ))}
        </nav>
        {error && <p role="alert">Could not load reviews.</p>}
        {reviews?.length === 0 && <p className="text-sm text-ink-subtle">Nothing here.</p>}
        {(reviews ?? []).map((r) => {
          const product = Array.isArray(r.products) ? r.products[0] : r.products;
          return (
            <article key={r.id} className="flex flex-wrap items-start gap-3 border-t border-border pt-3">
              <div className="flex-1">
                <p className="font-semibold">{product?.name ?? 'Product'} · <span aria-hidden className="text-brand-orange">{'★'.repeat(r.rating)}</span><span className="sr-only">{r.rating} out of 5</span></p>
                <p className="text-sm">{r.body ?? <em className="text-ink-subtle">No text, rating only.</em>}</p>
                <p className="text-xs text-ink-subtle">{new Date(r.created_at).toLocaleString('en-GH')}</p>
              </div>
              <div className="flex gap-2">
                {(['approved', 'rejected', 'pending'] as const).filter((s) => s !== tab).map((s) => (
                  <ActionForm key={s} action={moderateReview}>
                    <input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={s} />
                    <button className={s === 'approved' ? 'btn' : 'btn btn-secondary'}>{s === 'approved' ? 'Approve' : s === 'rejected' ? 'Reject' : 'Back to waiting'}</button>
                  </ActionForm>
                ))}
              </div>
            </article>
          );
        })}
      </section>
    </Shell>
  );
}
