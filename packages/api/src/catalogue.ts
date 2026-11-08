import { must, type Client } from './client.ts';

const PRODUCT_CARD = `id, slug, name, featured, specs,
  product_variants(id, sku, colour, price_pesewas, compare_at_pesewas, stock_on_hand, stock_reserved),
  product_media(storage_path, alt, sort_order)` as const;

export interface ProductCard {
  id: string;
  slug: string;
  name: string;
  model: string | null;
  pricePesewas: number;
  compareAtPesewas: number | null;
  inStock: boolean;
  image: { path: string; alt: string } | null;
}

type CardRow = {
  id: string; slug: string; name: string; specs: unknown;
  product_variants: { price_pesewas: number; compare_at_pesewas: number | null; stock_on_hand: number; stock_reserved: number }[];
  product_media: { storage_path: string; alt: string; sort_order: number }[];
};

export function toCard(p: CardRow): ProductCard {
  const variants = [...p.product_variants].sort((a, b) => a.price_pesewas - b.price_pesewas);
  const media = [...p.product_media].sort((a, b) => a.sort_order - b.sort_order)[0];
  const specs = (p.specs ?? {}) as Record<string, unknown>;
  return {
    id: p.id, slug: p.slug, name: p.name,
    model: typeof specs.model === 'string' ? specs.model : null,
    pricePesewas: variants[0]?.price_pesewas ?? 0,
    compareAtPesewas: variants[0]?.compare_at_pesewas ?? null,
    inStock: variants.some((v) => v.stock_on_hand - v.stock_reserved > 0),
    image: media ? { path: media.storage_path, alt: media.alt } : null,
  };
}

export async function listCategories(client: Client) {
  const rows = must(await client.from('categories')
    .select('id, slug, name, product_categories(count)').order('sort_order'));
  return rows.map((c) => ({
    id: c.id, slug: c.slug, name: c.name,
    productCount: (c.product_categories as unknown as { count: number }[])[0]?.count ?? 0,
  }));
}

export async function listProducts(client: Client, opts: { categorySlug?: string; query?: string; limit?: number } = {}) {
  let q = client.from('products').select(
    opts.categorySlug ? `${PRODUCT_CARD}, product_categories!inner(categories!inner(slug))` : PRODUCT_CARD,
  );
  if (opts.categorySlug) q = q.eq('product_categories.categories.slug', opts.categorySlug);
  if (opts.query) {
    const term = opts.query.replace(/[%_,()]/g, ' ').trim().slice(0, 60);
    if (term) q = q.or(`name.ilike.%${term}%,specs->>model.ilike.%${term}%`);
  }
  const rows = must(await q.order('featured', { ascending: false }).order('name').limit(opts.limit ?? 48));
  return (rows as unknown as CardRow[]).map(toCard);
}

export async function listCollection(client: Client, slug: string, limit = 8) {
  const rows = must(await client.from('collection_items')
    .select(`sort_order, collections!inner(slug), products!inner(${PRODUCT_CARD})`)
    .eq('collections.slug', slug).order('sort_order').limit(limit));
  return rows.map((r) => toCard(r.products as unknown as CardRow));
}

export async function getProduct(client: Client, slug: string) {
  const { data: row, error } = await client.from('products')
    .select(`id, slug, name, description, specs, age_min_months, age_max_months, max_rider_weight_kg,
      battery_voltage, charge_time_hours, assembly_required, safety_notes,
      product_variants(id, sku, colour, price_pesewas, compare_at_pesewas, stock_on_hand, stock_reserved, archived_at),
      product_media(storage_path, alt, sort_order, variant_id),
      reviews(rating, body, created_at)`)
    .eq('slug', slug).maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return null;
  const specs = (row.specs ?? {}) as Record<string, unknown>;
  return {
    id: row.id, slug: row.slug, name: row.name, description: row.description, specs,
    model: typeof specs.model === 'string' ? specs.model : null,
    features: Array.isArray(specs.features) ? (specs.features as string[]) : [],
    ageMinMonths: row.age_min_months, ageMaxMonths: row.age_max_months,
    maxRiderWeightKg: row.max_rider_weight_kg, safetyNotes: row.safety_notes, assemblyRequired: row.assembly_required,
    variants: row.product_variants.filter((v) => !v.archived_at).map((v) => ({
      id: v.id, sku: v.sku, colour: v.colour, pricePesewas: v.price_pesewas, compareAtPesewas: v.compare_at_pesewas,
      available: Math.max(0, v.stock_on_hand - v.stock_reserved),
    })),
    media: [...row.product_media].sort((a, b) => a.sort_order - b.sort_order)
      .map((m) => ({ path: m.storage_path, alt: m.alt, variantId: m.variant_id })),
    reviews: row.reviews,
  };
}
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

/** Prices and names for cart lines; the server re-prices at checkout anyway. */
export async function getVariants(client: Client, ids: string[]) {
  if (ids.length === 0) return [];
  const rows = must(await client.from('product_variants')
    .select('id, sku, colour, price_pesewas, stock_on_hand, stock_reserved, products!inner(slug, name, specs, product_media(storage_path, alt, sort_order))')
    .in('id', ids));
  return rows.map((v) => {
    const p = v.products as unknown as { slug: string; name: string; specs: Record<string, unknown>; product_media: { storage_path: string; alt: string; sort_order: number }[] };
    const media = [...p.product_media].sort((a, b) => a.sort_order - b.sort_order)[0];
    return {
      id: v.id, sku: v.sku, colour: v.colour, pricePesewas: v.price_pesewas,
      available: Math.max(0, v.stock_on_hand - v.stock_reserved),
      productSlug: p.slug, productName: p.name, model: typeof p.specs?.model === 'string' ? p.specs.model : null,
      image: media ? { path: media.storage_path, alt: media.alt } : null,
    };
  });
}
