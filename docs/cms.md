# CMS

Staff change what customers see on web and mobile without a release. Both apps render the same JSON content blocks, so one publish updates both.

## Content types

| Type | Staff control | Shows on |
| --- | --- | --- |
| Home composer (`home_sections`) | Ordered sections: hero carousel, category tiles, product rails, promo strip, brand row, rich text | Web home, app Home tab |
| Banners | Desktop + mobile images, link, start/end dates, placement | Home hero, category tops, in-app pop-up |
| Collections | Manual picks or rules (age range, price cap, new, on sale) | Product rails, landing pages |
| Pages | Block-built pages: rich text, image, product grid, FAQ, call to action | About, delivery & returns, safety guide, gift guides |
| Announcements | One-line bar with schedule and link | Top of web, banner in app |
| FAQs | Grouped Q&A | Help screens, product pages |
| Site settings | Accra zone map, Speedaf/EMS rate tables, free-delivery threshold, support contacts, pickup address | Checkout, footer, help |

Products, prices and stock are edited in the console's catalogue module, not as free-form content.

## Block format

Pages and rich sections store `blocks: Block[]`. Each block has a `type` and `props`; apps keep one renderer per type and **skip unknown types**, so old app builds survive new blocks.

```ts
type Block =
  | { id: string; type: 'rich_text'; props: { doc: TiptapJSON } }
  | { id: string; type: 'image'; props: { path: string; alt: string; link?: string } }
  | { id: string; type: 'product_grid'; props: { collectionSlug?: string; productIds?: string[]; limit: number } }
  | { id: string; type: 'faq'; props: { group: string } }
  | { id: string; type: 'cta'; props: { label: string; href: string } };
```

Add a block type: schema in `packages/core`, renderer in web and mobile, editor in console — in the same PR.

The schema is `pageBlocksSchema` / `richDocSchema` in `packages/core/src/rich-text.ts`; the console validates every save against it. Staff edit rich text as a small Markdown subset (`## heading`, `- bullet`, `1. item`, `**bold**`, `*italic*`, `[link](/path)`) that `markdownToDoc` / `docToMarkdown` convert to and from the stored Tiptap JSON without loss. A Tiptap editor can replace the textarea later without a data change. The `image` block has no renderer or editor yet.

## Roles

| Role | Catalogue | Content | Orders & delivery | Settings & staff |
| --- | --- | --- | --- | --- |
| Admin | Full | Full | Full | Full |
| Catalogue manager | Create, edit, price, stock | Read | Read | None |
| Content editor | Read | Create, edit, publish | None | None |
| Fulfilment | Read stock | None | Pack, book Speedaf/EMS, enter waybills, update status | None |
| Support | Read | Read | Read, notes, request refund | None |

Refunds above the threshold in `site_settings.refund_approval_threshold_pesewas` need an Admin.

## Publishing workflow

1. Save a **draft** (invisible to customers).
2. **Preview** in the real storefront via Next.js draft mode with a signed, short-lived token; mobile opens the same token through a preview deep link.
3. **Publish now** or **schedule** (`publish_at`); `publish_scheduled_content()` runs each minute via pg_cron.
4. Every publish writes a **revision** to `content_revisions`; restore any revision in one click.
5. Publish fires a database webhook → web `/api/revalidate` (`revalidateTag`); apps refetch on open; Realtime pushes home changes to open sessions.
