-- Site settings (support contacts, refund approval threshold, later delivery settings) belong to
-- admins, as docs/cms.md's role table says. The content migration let content editors change them.
drop policy site_settings_insert_staff on public.site_settings;
drop policy site_settings_update_staff on public.site_settings;
drop policy site_settings_delete_staff on public.site_settings;
drop policy site_settings_read on public.site_settings;

create policy site_settings_read on public.site_settings for select using (is_public or public.can('admin'));
create policy site_settings_insert_admin on public.site_settings for insert to authenticated
  with check (public.can('admin'));
create policy site_settings_update_admin on public.site_settings for update to authenticated
  using (public.can('admin')) with check (public.can('admin'));
create policy site_settings_delete_admin on public.site_settings for delete to authenticated
  using (public.can('admin'));

-- Settings saves are also snapshotted into content_revisions, which content editors can read;
-- keep the settings history to admins too.
drop policy content_revisions_read on public.content_revisions;
create policy content_revisions_read on public.content_revisions for select to authenticated
  using (public.can('content_editor') and (entity_type <> 'site_settings' or public.can('admin')));
