-- Catalogue: categories, brands, products, variants (price, stock, parcel size), media,
-- collections, reviews, wishlists. Stock columns are written only by SQL functions
-- through inventory_movements (commerce migration), never by clients or staff directly.

create type public.collection_kind as enum ('manual', 'rule');
create type public.review_status as enum ('pending', 'approved', 'rejected');

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  parent_id uuid references public.categories (id) on delete restrict,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parent_id <> id)
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  logo_path text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  brand_id uuid references public.brands (id) on delete set null,
  description jsonb, -- Tiptap JSON
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  age_min_months smallint check (age_min_months >= 0),
  age_max_months smallint check (age_max_months >= 0),
  max_rider_weight_kg numeric(5, 1) check (max_rider_weight_kg > 0),
  battery_voltage numeric(4, 1) check (battery_voltage > 0),
  charge_time_hours numeric(4, 1) check (charge_time_hours > 0),
  assembly_required boolean not null default false,
  safety_notes text,
  specs jsonb not null default '{}'::jsonb check (jsonb_typeof(specs) = 'object'),
  featured boolean not null default false,
  search tsvector generated always as (
    to_tsvector('simple', name || ' ' || coalesce(specs ->> 'model', ''))
  ) stored,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (age_min_months <= age_max_months),
  check (status <> 'scheduled' or publish_at is not null)
);
create index products_search_idx on public.products using gin (search);
create index products_name_trgm_idx on public.products using gin (name extensions.gin_trgm_ops);
create index products_brand_id_idx on public.products (brand_id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete restrict,
  sku text not null unique check (char_length(sku) between 1 and 64),
  colour text check (char_length(colour) <= 40),
  currency char(3) not null default 'GHS' check (currency = 'GHS'),
  price_pesewas bigint not null check (price_pesewas >= 0),
  compare_at_pesewas bigint check (compare_at_pesewas >= 0),
  stock_on_hand integer not null default 0,
  stock_reserved integer not null default 0,
  weight_grams integer check (weight_grams > 0),
  length_cm integer check (length_cm > 0),
  width_cm integer check (width_cm > 0),
  height_cm integer check (height_cm > 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (stock_reserved >= 0 and stock_on_hand >= stock_reserved)
);
create index product_variants_product_id_idx on public.product_variants (product_id);

create table public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  storage_path text not null,
  alt text not null check (char_length(alt) between 1 and 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_media_product_id_idx on public.product_media (product_id);
create index product_media_variant_id_idx on public.product_media (variant_id);

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, category_id)
);
create index product_categories_category_id_idx on public.product_categories (category_id);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  kind public.collection_kind not null default 'manual',
  rules jsonb, -- age range, price cap, new, on sale; read only when kind = 'rule'
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind = 'manual' or jsonb_typeof(rules) = 'object')
);

create table public.collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (collection_id, product_id)
);
create index collection_items_product_id_idx on public.collection_items (product_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text check (char_length(body) <= 2000),
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_user_id_idx on public.reviews (user_id);

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index wishlists_product_id_idx on public.wishlists (product_id);

do $$
declare t text;
begin
  foreach t in array array['categories', 'brands', 'products', 'product_variants', 'product_media',
    'product_categories', 'collections', 'collection_items', 'reviews', 'wishlists']
  loop
    execute format('create trigger %1$s_set_updated_at before update on public.%1$I
      for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- Read policies. Child tables lean on the products policy: their subquery only sees
-- products the caller may see.
create policy categories_read on public.categories for select
  using ((is_active and archived_at is null) or public.can('catalogue_manager'));
create policy brands_read on public.brands for select
  using (archived_at is null or public.can('catalogue_manager'));
create policy products_read on public.products for select
  using ((status = 'published' and archived_at is null) or public.can('catalogue_manager'));
create policy product_variants_read on public.product_variants for select
  using ((archived_at is null and exists (select 1 from public.products p where p.id = product_id))
         or public.can('catalogue_manager'));
create policy product_media_read on public.product_media for select
  using (exists (select 1 from public.products p where p.id = product_id));
create policy product_categories_read on public.product_categories for select
  using (exists (select 1 from public.products p where p.id = product_id));
create policy collections_read on public.collections for select
  using ((status = 'published' and archived_at is null) or public.can('catalogue_manager'));
create policy collection_items_read on public.collection_items for select
  using (exists (select 1 from public.collections c where c.id = collection_id)
         and exists (select 1 from public.products p where p.id = product_id));
create policy reviews_read on public.reviews for select
  using (status = 'approved' or user_id = auth.uid() or public.can('catalogue_manager'));

-- Catalogue manager writes (role + MFA). Reviews: moderation only; customer inserts
-- arrive with the verified-buyer rule in the commerce migration.
do $$
declare t text;
begin
  foreach t in array array['categories', 'brands', 'products', 'product_variants', 'product_media',
    'product_categories', 'collections', 'collection_items']
  loop
    execute format('create policy %1$s_insert_staff on public.%1$I for insert to authenticated
      with check (public.can(''catalogue_manager''))', t);
    execute format('create policy %1$s_update_staff on public.%1$I for update to authenticated
      using (public.can(''catalogue_manager'')) with check (public.can(''catalogue_manager''))', t);
  end loop;
  -- Hard delete only for join rows and media; catalogue rows are archived instead.
  foreach t in array array['product_media', 'product_categories', 'collection_items'] loop
    execute format('create policy %1$s_delete_staff on public.%1$I for delete to authenticated
      using (public.can(''catalogue_manager''))', t);
  end loop;
end;
$$;

create policy reviews_moderate on public.reviews for update to authenticated
  using (public.can('catalogue_manager')) with check (public.can('catalogue_manager'));

create policy wishlists_own_read on public.wishlists for select to authenticated
  using (user_id = auth.uid());
create policy wishlists_own_insert on public.wishlists for insert to authenticated
  with check (user_id = auth.uid());
create policy wishlists_own_delete on public.wishlists for delete to authenticated
  using (user_id = auth.uid());

-- Privileges. Anon only reads. Stock columns are never client-writable.
revoke insert, update, delete on public.categories, public.brands, public.products,
  public.product_variants, public.product_media, public.product_categories, public.collections,
  public.collection_items, public.reviews, public.wishlists from anon;

revoke insert, update on public.product_variants from authenticated;
grant insert (id, product_id, sku, colour, price_pesewas, compare_at_pesewas, weight_grams,
  length_cm, width_cm, height_cm, archived_at) on public.product_variants to authenticated;
grant update (sku, colour, price_pesewas, compare_at_pesewas, weight_grams, length_cm, width_cm,
  height_cm, archived_at) on public.product_variants to authenticated;

revoke update on public.reviews from authenticated;
grant update (status) on public.reviews to authenticated;
revoke update on public.wishlists from authenticated;
