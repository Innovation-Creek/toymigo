# apps/web — customer storefront (Next.js)

- Next.js App Router, React Server Components by default; `"use client"` only for interactive parts (cart, checkout, auth forms, Realtime status).
- Supabase via `@supabase/ssr`: `lib/supabase/server.ts` (cookies) and `lib/supabase/browser.ts`. Only the publishable key and URL in this app.
- Data access through `@toymigo/api`; don't write ad-hoc queries in pages.
- Catalogue and CMS pages are cached with tags (`product:<slug>`, `page:<slug>`, `home`); `/api/revalidate` (secret-protected) is called by the DB webhook on publish.
- Checkout: call `delivery-options` then `checkout-create`; redirect to Paystack `authorization_url`; `/checkout/complete` only displays status via Realtime.
- Accra addresses show a single Yango line; other addresses show Speedaf and Ghana Post EMS cards — the customer must pick one. Logic comes from the `delivery-options` response, not from the client.
- Prices with `formatGHS()`; images through the Storage transform helper (WebP, sized per breakpoint).
- SEO: metadata per product/page, JSON-LD `Product`, sitemap, robots.
- Styling: Tailwind with tokens from `@toymigo/design-tokens`; WCAG 2.2 AA.
- Routes: `/`, `/c/[slug]`, `/products/[slug]`, `/search`, `/cart`, `/checkout`, `/checkout/complete`, `/account`, `/account/orders/[id]`, `/info/[slug]` (CMS pages), `/login`.
