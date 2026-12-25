# apps/console — staff console + CMS (Next.js)

- Separate deployment and domain from the storefront. Staff only.
- `middleware.ts` requires a session, a staff role (`is_staff()`) and MFA (`aal2`); otherwise redirect to `/login` or `/mfa`.
- Uses the signed-in staff user's JWT, **never** the service-role key. RLS + `can('<role>')` enforce permissions; hide UI the role can't use, but never rely on hiding.
- Writes through server actions calling `@toymigo/api` or SQL functions (`adjust_stock`, `record_waybill`) or Edge Functions (`delivery-dispatch`, refunds).
- Stock changes only via `adjust_stock` (writes `inventory_movements`). Order status changes go through the update that the state-machine trigger validates.
- UI: shadcn/ui, TanStack Table for lists (server-side paging, filters in the URL), react-hook-form + zod schemas from `@toymigo/core`.
- CMS editors: Tiptap for rich text (stored as JSON), block editor for pages, drag-to-order for home sections, preview button (draft-mode link), schedule, revision history with restore.
- Sections: Dashboard · Catalogue (products, categories, brands, collections, reviews) · Content (home, banners, pages, announcements, FAQs) · Orders (list, detail, refunds) · Fulfilment (To-book queue for Speedaf/EMS, dispatch, deliveries) · Customers · Settings (Accra zone map, carrier rates, site settings, staff and roles).
- The Accra zone editor draws a polygon on a map and saves GeoJSON to `delivery_zones.polygon`.
- Staff guide at `/help`: text lives in `lib/help.ts`. When a screen's labels or steps change, update its topic in the same PR.
