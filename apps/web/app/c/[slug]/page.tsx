import { listCategories, listProducts } from '@toymigo/api';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductGrid } from '@/components/product-card';
import { publicClient } from '@/lib/supabase/public';

export const revalidate = 300;

async function load(slug: string) {
  const client = publicClient();
  const category = (await listCategories(client)).find((c) => c.slug === slug);
  return category ? { category, products: await listProducts(client, { categorySlug: slug }) } : null;
}

export async function generateMetadata({ params }: PageProps<'/c/[slug]'>): Promise<Metadata> {
  const data = await load((await params).slug);
  return { title: data?.category.name ?? 'Category' };
}

export default async function CategoryPage({ params }: PageProps<'/c/[slug]'>) {
  const data = await load((await params).slug);
  if (!data) notFound();
  return (
    <div className="flex flex-col gap-4 pt-2">
      <h1 className="text-3xl font-semibold text-brand-blue">{data.category.name}</h1>
      <ProductGrid products={data.products} />
    </div>
  );
}
