import type { ChildAgeGroup } from './account.ts';
import { must, type Client } from './client.ts';

const PRODUCT_CARD = `id, slug, name, featured, specs, created_at,
  product_variants(id, sku, colour, price_pesewas, compare_at_pesewas, stock_on_hand, stock_reserved),
  product_media(storage_path, alt, sort_order)` as const;
const PRODUCT_CARD_VARIANT_FILTER = `id, slug, name, featured, specs, created_at,
  product_variants!inner(id, sku, colour, price_pesewas, compare_at_pesewas, stock_on_hand, stock_reserved),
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
  /** Variant a quick "add to cart" uses: the cheapest in stock, else the cheapest. */
  variantId: string | null;
  seats: number | null;
  battery: string | null;
  /** First listed feature, for one-line summaries. */
  highlight: string | null;
  featured: boolean;
  createdAt: string;
}

type CardRow = {
  id: string; slug: string; name: string; specs: unknown; featured: boolean; created_at: string;
  product_variants: { id: string; price_pesewas: number; compare_at_pesewas: number | null; stock_on_hand: number; stock_reserved: number }[];
  product_media: { storage_path: string; alt: string; sort_order: number }[];
};

export function toCard(p: CardRow): ProductCard {
  const variants = [...p.product_variants].sort((a, b) => a.price_pesewas - b.price_pesewas);
  const shown = variants.find((v) => v.stock_on_hand - v.stock_reserved > 0) ?? variants[0];
  const media = [...p.product_media].sort((a, b) => a.sort_order - b.sort_order)[0];
  const specs = (p.specs ?? {}) as Record<string, unknown>;
  return {
    id: p.id, slug: p.slug, name: p.name,
    model: typeof specs.model === 'string' ? specs.model : null,
    pricePesewas: shown?.price_pesewas ?? 0,
    compareAtPesewas: shown?.compare_at_pesewas ?? null,
    inStock: variants.some((v) => v.stock_on_hand - v.stock_reserved > 0),
    image: media ? { path: media.storage_path, alt: media.alt } : null,
    variantId: shown?.id ?? null,
    seats: typeof specs.seats === 'number' ? specs.seats : null,
    battery: typeof specs.battery === 'string' ? specs.battery : null,
    highlight: Array.isArray(specs.features) && typeof specs.features[0] === 'string' ? specs.features[0] : null,
    featured: p.featured, createdAt: p.created_at,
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

export type ProductSort = 'popular' | 'newest' | 'price';
export interface ProductFilters {
  categorySlug?: string; query?: string; limit?: number; sort?: ProductSort;
  seats?: number[]; batteryVoltages?: number[]; features?: string[]; colours?: string[];
  minPesewas?: number; maxPesewas?: number;
  /** Children's age groups from the profile: only ride-ons that suit at least one. */
  ageGroups?: readonly ChildAgeGroup[];
}

/** Popular = featured first (stable), newest = latest first, price = cheapest first. Returns a new array. */
export function sortCards(cards: ProductCard[], sort: ProductSort = 'popular'): ProductCard[] {
  const out = [...cards];
  if (sort === 'price') return out.sort((a, b) => a.pricePesewas - b.pricePesewas);
  if (sort === 'newest') return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return out.sort((a, b) => Number(b.featured) - Number(a.featured));
}

// Each profile age group in months, inclusive. "9+" is open-ended.
const AGE_GROUP_MONTHS: Record<ChildAgeGroup, [number, number]> = { '1-2': [12, 35], '3-5': [36, 71], '6-8': [72, 107], '9+': [108, 1200] };

/** PostgREST or-filter: products whose age range overlaps any of the groups; null when there are none. */
export function ageGroupFilter(groups: readonly ChildAgeGroup[]): string | null {
  if (groups.length === 0) return null;
  return groups.map((g) => {
    const [min, max] = AGE_GROUP_MONTHS[g];
    return `and(or(age_min_months.lte.${max},age_min_months.is.null),or(age_max_months.gte.${min},age_max_months.is.null))`;
  }).join(',');
}

export async function listProducts(client: Client, opts: ProductFilters = {}) {
  // Colour and price live on variants: an inner join keeps only products with a matching variant.
  const byVariant = !!opts.colours?.length || opts.minPesewas !== undefined || opts.maxPesewas !== undefined;
  const select = byVariant ? PRODUCT_CARD_VARIANT_FILTER : PRODUCT_CARD;
  let q = client.from('products').select(
    opts.categorySlug ? `${select}, product_categories!inner(categories!inner(slug))` : select,
  );
  if (opts.categorySlug) q = q.eq('product_categories.categories.slug', opts.categorySlug);
  if (opts.query) {
    const term = opts.query.replace(/[%_,()]/g, ' ').trim().slice(0, 60);
    if (term) q = q.or(`name.ilike.%${term}%,specs->>model.ilike.%${term}%`);
  }
  const ages = ageGroupFilter(opts.ageGroups ?? []);
  if (ages) q = q.or(ages);
  if (opts.seats?.length) q = q.in('specs->>seats', opts.seats.map(String));
  if (opts.batteryVoltages?.length) q = q.in('battery_voltage', opts.batteryVoltages);
  if (opts.features?.length) q = q.filter('specs->features', 'cs', JSON.stringify(opts.features));
  if (opts.colours?.length) q = q.in('product_variants.colour', opts.colours);
  if (opts.minPesewas !== undefined) q = q.gte('product_variants.price_pesewas', opts.minPesewas);
  if (opts.maxPesewas !== undefined) q = q.lte('product_variants.price_pesewas', opts.maxPesewas);
  const ordered = opts.sort === 'newest' ? q.order('created_at', { ascending: false }) : q.order('featured', { ascending: false }).order('name');
  const rows = must(await ordered.limit(opts.limit ?? 48));
  // shortcut: price sorting happens on the fetched page (PostgREST can't order by a child row); fine below ~48 products per query.
  return sortCards((rows as unknown as CardRow[]).map(toCard), opts.sort);
}

/** Values the Filters screen offers, taken from the published catalogue. */
export async function listFacets(client: Client) {
  const rows = must(await client.from('products').select('specs, battery_voltage, product_variants(colour)'));
  const uniq = <T>(xs: T[]) => [...new Set(xs)];
  const specs = rows.map((r) => (r.specs ?? {}) as Record<string, unknown>);
  return {
    seats: uniq(specs.flatMap((s) => (typeof s.seats === 'number' ? [s.seats] : []))).sort((a, b) => a - b),
    batteryVoltages: uniq(rows.flatMap((r) => (r.battery_voltage ? [Number(r.battery_voltage)] : []))).sort((a, b) => a - b),
    features: uniq(specs.flatMap((s) => (Array.isArray(s.features) ? s.features.filter((f): f is string => typeof f === 'string') : []))).sort(),
    colours: uniq(rows.flatMap((r) => r.product_variants.flatMap((v) => (v.colour ? [v.colour] : [])))).sort(),
  };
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
      reviews(rating, body, status, created_at)`)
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
    // RLS also returns the viewer's own pending review; only approved ones are public.
    reviews: row.reviews.filter((r) => r.status === 'approved').map(({ rating, body, created_at }) => ({ rating, body, created_at })),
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
