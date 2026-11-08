-- Content (CMS): banners, pages, home sections, announcements, FAQs, settings, revisions.
-- Visitors read published rows inside their time window; content editors write with MFA.

create type public.home_section_kind as enum (
  'hero_carousel', 'category_tiles', 'product_rail', 'promo_strip', 'brand_row', 'rich_text'
);

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null check (placement ~ '^[a-z_]+$'),
  title text check (char_length(title) <= 120),
  image_desktop_path text,
  image_mobile_path text not null,
  alt text check (char_length(alt) <= 200),
  link_url text check (link_url ~ '^(/|https://)'),
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 120),
  blocks jsonb not null default '[]'::jsonb check (jsonb_typeof(blocks) = 'array'),
  seo_description text check (char_length(seo_description) <= 300),
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'scheduled' or publish_at is not null)
);

create table public.home_sections (
  id uuid primary key default gen_random_uuid(),
  kind public.home_section_kind not null,
  title text check (char_length(title) <= 120),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 1 and 200),
  link_url text check (link_url ~ '^(/|https://)'),
  starts_at timestamptz,
  ends_at timestamptz,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  group_name text not null check (char_length(group_name) between 1 and 80),
  question text not null check (char_length(question) between 1 and 300),
  answer text not null check (char_length(answer) between 1 and 4000),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z_]+$'),
  value jsonb not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  snapshot jsonb not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index content_revisions_entity_idx on public.content_revisions (entity_type, entity_id, created_at desc);

-- Every content write keeps a snapshot for history and restore.
create function public.record_content_revision() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.content_revisions (entity_type, entity_id, snapshot, created_by)
  values (tg_table_name, new.id, to_jsonb(new), auth.uid());
  return new;
end;
$$;
revoke execute on function public.record_content_revision() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['banners', 'pages', 'home_sections', 'announcements', 'faqs', 'site_settings', 'content_revisions']
  loop
    execute format('create trigger %1$s_set_updated_at before update on public.%1$I
      for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke insert, update, delete on public.%I from anon', t);
  end loop;
  foreach t in array array['banners', 'pages', 'home_sections', 'announcements', 'faqs', 'site_settings']
  loop
    execute format('create trigger %1$s_revision after insert or update on public.%1$I
      for each row execute function public.record_content_revision()', t);
    execute format('create policy %1$s_insert_staff on public.%1$I for insert to authenticated
      with check (public.can(''content_editor''))', t);
    execute format('create policy %1$s_update_staff on public.%1$I for update to authenticated
      using (public.can(''content_editor'')) with check (public.can(''content_editor''))', t);
    execute format('create policy %1$s_delete_staff on public.%1$I for delete to authenticated
      using (public.can(''content_editor''))', t);
  end loop;
end;
$$;

create policy banners_read on public.banners for select using (
  (status = 'published' and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
  or public.can('content_editor'));
create policy pages_read on public.pages for select using (
  (status = 'published' and archived_at is null) or public.can('content_editor'));
create policy home_sections_read on public.home_sections for select using (
  status = 'published' or public.can('content_editor'));
create policy announcements_read on public.announcements for select using (
  (status = 'published' and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
  or public.can('content_editor'));
create policy faqs_read on public.faqs for select using (is_active or public.can('content_editor'));
create policy site_settings_read on public.site_settings for select using (is_public or public.can('content_editor'));
create policy content_revisions_read on public.content_revisions for select to authenticated
  using (public.can('content_editor'));
revoke insert, update, delete on public.content_revisions from authenticated;

-- pg_cron, each minute: scheduled → published once publish_at has passed.
create function public.publish_scheduled_content() returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.pages set status = 'published' where status = 'scheduled' and publish_at <= now();
  update public.products set status = 'published' where status = 'scheduled' and publish_at <= now();
  update public.collections set status = 'published' where status = 'scheduled' and publish_at <= now();
end;
$$;
revoke execute on function public.publish_scheduled_content() from public, anon, authenticated;
