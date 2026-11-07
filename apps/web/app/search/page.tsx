import { listProducts } from '@toymigo/api';
import { ProductGrid } from '@/components/product-card';
import { publicClient } from '@/lib/supabase/public';

export const metadata = { title: 'Search' };

export default async function SearchPage({ searchParams }: PageProps<'/search'>) {
  const raw = (await searchParams).q;
  const q = typeof raw === 'string' ? raw.slice(0, 60) : '';
  const products = await listProducts(publicClient(), q ? { query: q } : {});
  return (
    <div className="flex flex-col gap-4 pt-2">
      <form action="/search" role="search">
        <label htmlFor="q" className="sr-only">Search ride-ons</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder="Search by name or model, e.g. OYT-988B"
          className="h-12 w-full rounded-full bg-surface px-5 shadow-sm outline-none" />
      </form>
      <h1 className="text-2xl font-semibold">{q ? `Results for “${q}”` : 'All ride-ons'}</h1>
      <ProductGrid products={products} />
    </div>
  );
}
