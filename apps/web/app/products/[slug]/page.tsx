import { getProduct, reviewSummary } from '@toymigo/api';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { AddToCart } from '@/components/add-to-cart';
import { Blocks } from '@/components/blocks';
import { CheckIcon } from '@/components/icons';
import { ReviewForm } from '@/components/review-form';
import { env } from '@/lib/env';
import { productImage } from '@/lib/media';
import { publicClient } from '@/lib/supabase/public';

export const revalidate = 300;
const load = cache(async (slug: string) => getProduct(publicClient(), slug));

export async function generateMetadata({ params }: PageProps<'/products/[slug]'>): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return { title: 'Not found' };
  return { title: p.name, openGraph: { images: p.media[0] ? [productImage(p.media[0].path)] : [] } };
}

const months = (m: number | null) => (m === null ? null : m % 12 === 0 ? `${m / 12} yrs` : `${m} months`);

export default async function ProductPage({ params }: PageProps<'/products/[slug]'>) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const specs = p.specs as Record<string, string | number>;
  const facts = [
    ['Battery', specs.battery], ['Motors', specs.motors], ['Drive', specs.drive], ['Seats', specs.seats],
    ['Age', p.ageMinMonths !== null ? `${months(p.ageMinMonths)} – ${months(p.ageMaxMonths)}` : null],
    ['Max rider', p.maxRiderWeightKg ? `${p.maxRiderWeightKg} kg` : null],
    ['Assembly', p.assemblyRequired ? 'Some assembly needed' : 'Ready to ride'],
  ].filter(([, v]) => v);
  const summary = reviewSummary(p.reviews);
  const cheapest = Math.min(...p.variants.map((v) => v.pricePesewas));
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.model ?? undefined,
    image: p.media.map((m) => productImage(m.path)),
    offers: { '@type': 'Offer', priceCurrency: 'GHS', price: (cheapest / 100).toFixed(2), url: `${env.siteUrl}/products/${p.slug}`,
      availability: p.variants.some((v) => v.available > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
    ...(summary.average !== null ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: summary.average, reviewCount: summary.count } } : {}),
  };

  return (
    <div className="grid gap-8 pt-2 md:grid-cols-2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="grid aspect-square place-items-center overflow-hidden rounded-[32px] bg-tint-blue">
        {p.media[0] && <img src={productImage(p.media[0].path)} alt={p.media[0].alt} className="h-full w-full object-contain mix-blend-multiply" />}
      </div>
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-3xl font-semibold text-brand-blue">{p.name}</h1>
          {p.model && <p className="text-ink-subtle">Model {p.model}{specs.seats ? ` · ${specs.seats === 2 ? 'Two seats' : 'One seat'}` : ''}</p>}
        </div>
        <AddToCart variants={p.variants} />
        {p.features.length > 0 && (
          <ul className="grid grid-cols-2 gap-2">
            {p.features.map((f) => <li key={f} className="flex items-center gap-2 rounded-2xl bg-surface p-3 text-sm font-semibold"><span className="text-success"><CheckIcon /></span>{f}</li>)}
          </ul>
        )}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-surface p-4 text-sm">
          {facts.map(([k, v]) => <div key={String(k)} className="contents"><dt className="text-ink-subtle">{k}</dt><dd className="font-semibold">{String(v)}</dd></div>)}
        </dl>
        {p.description && <Blocks blocks={[{ id: 'd', type: 'rich_text', props: { doc: p.description } }]} />}
        {p.safetyNotes && <p className="rounded-2xl bg-tint-yellow p-4 text-sm"><strong>Safety: </strong>{p.safetyNotes}</p>}
        <section aria-labelledby="reviews" className="flex flex-col gap-3">
          <h2 id="reviews" className="text-xl font-semibold">
            Reviews{summary.average !== null && <span className="ml-2 text-base font-normal text-ink-subtle">{summary.average} out of 5 · {summary.count} review{summary.count === 1 ? '' : 's'}</span>}
          </h2>
          {p.reviews.length === 0 && <p className="text-sm text-ink-subtle">No reviews yet.</p>}
          <ul className="flex flex-col gap-2">
            {p.reviews.map((r, i) => (
              <li key={i} className="rounded-2xl bg-surface p-3 text-sm">
                <p><span aria-hidden className="text-brand-orange">{'★'.repeat(r.rating)}</span><span className="sr-only">{r.rating} out of 5</span> <span className="text-ink-subtle">· Verified buyer · {new Date(r.created_at).toLocaleDateString('en-GH')}</span></p>
                {r.body && <p className="mt-1">{r.body}</p>}
              </li>
            ))}
          </ul>
          <ReviewForm productId={p.id} slug={p.slug} />
        </section>
      </div>
    </div>
  );
}
