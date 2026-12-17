import { listCategories, listCollection } from '@toymigo/api';
import Link from 'next/link';
import { ProductGrid } from '@/components/product-card';
import { publicClient } from '@/lib/supabase/public';
import { getHome, listBanners } from '@toymigo/api';
import { HeroBanners } from '@/components/hero-banners';

export const revalidate = 300;

export default async function Home() {
  const client = publicClient();
  const [{ sections }, categories] = await Promise.all([getHome(client), listCategories(client)]);
  const total = categories.reduce((n, c) => n + c.productCount, 0);

  const rendered = await Promise.all(sections.map(async (s) => {
    const config = (s.config ?? {}) as Record<string, unknown>;
    if (s.kind === 'hero_carousel') {
      return <HeroBanners key={s.id} banners={await listBanners(client, 'home_hero')} label={s.title ?? 'Featured'} />;
    }
    if (s.kind === 'category_tiles') {
      return (
        <section key={s.id} aria-labelledby={`s-${s.id}`}>
          <h2 id={`s-${s.id}`} className="sr-only">{s.title ?? 'Shop by ride'}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <li><Link href="/search" className="flex h-24 flex-col items-center justify-center rounded-[18px] bg-accent font-semibold">All rides<span className="text-xs font-normal">{total}</span></Link></li>
            {categories.map((c) => (
              <li key={c.id}><Link href={`/c/${c.slug}`} className="flex h-24 flex-col items-center justify-center rounded-[18px] bg-surface font-semibold shadow-sm">{c.name}<span className="text-xs font-normal text-ink-subtle">{c.productCount}</span></Link></li>
            ))}
          </ul>
        </section>
      );
    }
    if (s.kind === 'product_rail' && typeof config.collectionSlug === 'string') {
      const products = await listCollection(client, config.collectionSlug, Number(config.limit ?? 8));
      return (
        <section key={s.id} aria-labelledby={`s-${s.id}`} className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 id={`s-${s.id}`} className="text-xl font-semibold">{s.title}</h2>
            <Link href="/search" className="text-sm text-ink-subtle">View all</Link>
          </div>
          <ProductGrid products={products} />
        </section>
      );
    }
    return null; // unknown or not-yet-rendered section kinds are skipped
  }));

  return (
    <div className="flex flex-col gap-8 pt-2">
      <h1 className="text-4xl font-semibold leading-tight text-brand-blue md:text-5xl">Ride-On<br /><span className="text-brand-orange">Toys for Kids</span></h1>
      {rendered}
    </div>
  );
}
