import { listCategories, listProducts, listPublishedPageSlugs } from '@toymigo/api';
import type { MetadataRoute } from 'next';
import { env } from '@/lib/env';
import { publicClient } from '@/lib/supabase/public';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const client = publicClient();
  const [products, categories, pages] = await Promise.all([listProducts(client, { limit: 1000 }), listCategories(client), listPublishedPageSlugs(client)]);
  return [
    { url: env.siteUrl },
    ...categories.map((c) => ({ url: `${env.siteUrl}/c/${c.slug}` })),
    ...products.map((p) => ({ url: `${env.siteUrl}/products/${p.slug}` })),
    ...pages.map((p) => ({ url: `${env.siteUrl}/info/${p.slug}`, lastModified: p.updated_at })),
  ];
}
