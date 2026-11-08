-- Staff can list the image files they manage. Storage removes and upserts only rows the caller can
-- select, so without this a console "remove photo" deleted the row but silently left the file.
-- Customers still load images through the public bucket URLs, which don't use these policies.
create policy product_media_read_staff on storage.objects for select to authenticated
  using (bucket_id = 'product-media' and public.can('catalogue_manager'));
create policy content_media_read_staff on storage.objects for select to authenticated
  using (bucket_id = 'content-media' and public.can('content_editor'));
