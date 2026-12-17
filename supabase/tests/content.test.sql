begin;
create extension if not exists pgtap with schema extensions;
select plan(21);
-- Start from an empty dataset; the rollback at the end restores the seed.
truncate auth.users, public.products, public.categories, public.brands, public.collections, public.promotions,
  public.pages, public.banners, public.announcements, public.home_sections, public.site_settings, public.faqs,
  public.carriers, public.content_revisions, public.audit_log, public.notifications, public.webhook_events cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000e1', 'edit@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000e1', 'content_editor'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin');

insert into public.pages (slug, title, blocks, status) values
  ('about', 'About', '[]', 'published'),
  ('draft-page', 'Draft', '[]', 'draft');
insert into public.banners (placement, image_mobile_path, status, starts_at, ends_at) values
  ('home_hero', 'banners/live.webp', 'published', now() - interval '1 day', now() + interval '1 day'),
  ('home_hero', 'banners/expired.webp', 'published', now() - interval '2 days', now() - interval '1 day');
insert into public.announcements (message, status) values ('Free delivery in Accra', 'published');
insert into public.site_settings (key, value, is_public) values
  ('support_phone', '"+233200000000"', true),
  ('internal_note', '"staff only"', false);
insert into public.home_sections (kind, config, sort_order, status) values ('product_rail', '{}', 1, 'published');

select throws_ok($$insert into public.pages (slug, title, blocks) values ('bad', 'Bad', '{}')$$,
  '23514', null, 'page blocks must be a JSON array');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select results_eq($$select slug from public.pages$$, $$values ('about'::text)$$, 'anon sees only published pages');
select is((select count(*) from public.banners)::int, 1, 'anon sees only banners inside their window');
select results_eq($$select key from public.site_settings$$, $$values ('support_phone'::text)$$, 'anon sees only public settings');
select is((select count(*) from public.announcements)::int, 1, 'anon sees published announcements');
select is((select count(*) from public.home_sections)::int, 1, 'anon sees published home sections');
select is((select count(*) from public.content_revisions)::int, 0, 'anon sees no revisions');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$insert into public.faqs (group_name, question, answer) values ('g', 'q', 'a')$$,
  '42501', null, 'customer cannot write content');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$insert into public.faqs (group_name, question, answer) values ('g', 'q', 'a')$$,
  '42501', null, 'content editor without aal2 cannot write content');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$insert into public.faqs (group_name, question, answer) values ('g', 'q', 'a')$$,
  'content editor with aal2 can write content');
select is((select count(*) from public.pages)::int, 2, 'content editor sees drafts');
select is((select count(*) from public.content_revisions where entity_type = 'faqs')::int, 1,
  'content writes record a revision');

-- Site settings belong to admins (docs/cms.md roles): content editors can't see private ones or change any.
select results_eq($$select key from public.site_settings$$, $$values ('support_phone'::text)$$,
  'content editor sees only public settings');
select throws_ok($$insert into public.site_settings (key, value) values ('x', '1')$$,
  '42501', null, 'content editor cannot add settings');
select is_empty($$update public.site_settings set value = '"+233999999999"' where key = 'support_phone' returning key$$,
  'content editor cannot change settings');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal1"}', true);
select is_empty($$update public.site_settings set value = '"+233999999999"' where key = 'support_phone' returning key$$,
  'admin without aal2 cannot change settings');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal2"}', true);
select is((select count(*) from public.site_settings)::int, 2, 'admin sees private settings');
select results_eq($$update public.site_settings set value = '"+233999999999"' where key = 'support_phone' returning key$$,
  $$values ('support_phone'::text)$$, 'admin with aal2 can change settings');
select ok((select count(*) from public.content_revisions where entity_type = 'site_settings') > 0,
  'admin sees settings history');

-- Every settings save is snapshotted into content_revisions; editors must not read private values there.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated","aal":"aal2"}', true);
select is_empty($$select 1 from public.content_revisions where entity_type = 'site_settings'$$,
  'content editor cannot read settings history');

reset role;
select public.publish_scheduled_content();
update public.pages set status = 'scheduled', publish_at = now() - interval '1 minute' where slug = 'draft-page';
select public.publish_scheduled_content();
select is((select status::text from public.pages where slug = 'draft-page'), 'published',
  'publish_scheduled_content publishes due rows');

select * from finish();
rollback;
