import { getProduct } from '@toymigo/api';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { AddToCart } from '@/components/add-to-cart';
import { Blocks } from '@/components/blocks';
import { CheckIcon } from '@/components/icons';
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
  const cheapest = Math.min(...p.variants.map((v) => v.pricePesewas));
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.model ?? undefined,
    image: p.media.map((m) => productImage(m.path)),
    offers: { '@type': 'Offer', priceCurrency: 'GHS', price: (cheapest / 100).toFixed(2), url: `${env.siteUrl}/products/${p.slug}`,
      availability: p.variants.some((v) => v.available > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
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
      </div>
    </div>
  );
}
