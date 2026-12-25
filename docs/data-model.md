# Data model

Five domains in one Postgres database. Orders copy product names, prices and addresses at purchase time, so later catalogue edits never rewrite history.

## Tables by domain

### Identity
| Table | Key columns | Notes |
| --- | --- | --- |
| `profiles` | `id` (= `auth.users.id`), `full_name`, `phone`, `email`, `expo_push_token`, `marketing_opt_in`, `city`, `child_age_groups` (`text[]` of `1-2`, `3-5`, `6-8`, `9+`; ranges only, never names or birthdays) | Created by trigger on sign-up |
| `staff_roles` | `user_id`, `role` (`admin`, `catalogue_manager`, `content_editor`, `fulfilment`, `support`) | Never client-editable. Admin implies all roles |

### Catalogue
| Table | Key columns | Notes |
| --- | --- | --- |
| `categories` | `slug`, `name`, `parent_id`, `sort_order`, `is_active` | Tree |
| `brands` | `slug`, `name`, `logo_path` | |
| `products` | `slug`, `name`, `description` (Tiptap JSON), `status`, `publish_at`, `age_min_months`, `age_max_months`, `max_rider_weight_kg`, `battery_voltage`, `charge_time_hours`, `assembly_required`, `safety_notes`, `specs` (jsonb), `featured`, `search` (tsvector) | Toy-specific fields for ride-ons |
| `product_variants` | `sku`, `product_id`, `colour`, `price_pesewas`, `compare_at_pesewas`, `stock_on_hand`, `stock_reserved`, `weight_grams`, `length_cm`, `width_cm`, `height_cm` | Price, stock and parcel size live here |
| `product_media` | `product_id`, `variant_id`, `storage_path`, `alt`, `sort_order` | |
| `product_categories` | `product_id`, `category_id` | |
| `collections`, `collection_items` | `kind` (manual / rule), `rules` (jsonb) | Rules: age range, price cap, new, on sale |
| `reviews` | `product_id`, `user_id`, `rating`, `status` | Only verified buyers; moderated |
| `wishlists` | `user_id`, `product_id` | |
| `product_alerts` | `user_id`, `product_id`, `kind` (`price_drop`, `back_in_stock`) | One-shot: the variant trigger queues a notification and deletes the row |

### Content (CMS)
| Table | Key columns |
| --- | --- |
| `banners` | `placement`, `image_desktop_path`, `image_mobile_path`, `link_url`, `starts_at`, `ends_at`, `status` |
| `pages` | `slug`, `title`, `blocks` (jsonb array of typed blocks), `status`, `publish_at` |
| `home_sections` | `kind` (hero_carousel, category_tiles, product_rail, promo_strip, brand_row, rich_text), `config`, `sort_order`, `status` |
| `announcements` | `message`, `link_url`, `starts_at`, `ends_at`, `status` |
| `faqs` | `group_name`, `question`, `answer`, `sort_order` |
| `site_settings` | `key`, `value` (jsonb), `is_public` |
| `content_revisions` | `entity_type`, `entity_id`, `snapshot`, `created_by` |

### Commerce
| Table | Key columns | Notes |
| --- | --- | --- |
| `addresses` | `user_id`, `recipient_name`, `recipient_phone`, `line1`, `landmark`, `city`, `region`, `ghanapost_gps`, `lat`, `lng` | Map pin drives carrier choice |
| `carts`, `cart_items` | `user_id`, `variant_id`, `quantity` | Synced from device when signed in |
| `promotions` | `code`, `kind` (percent / fixed), `value`, `min_subtotal_pesewas`, `max_uses`, `starts_at`, `ends_at` | Validated server-side only |
| `orders` | `number`, `user_id`, `status`, `channel`, `subtotal_pesewas`, `discount_pesewas`, `delivery_fee_pesewas`, `total_pesewas`, `carrier_code`, `shipping_address` (snapshot), `reservation_expires_at`, `paid_at` | Check: total = subtotal − discount + delivery |
| `order_items` | `product_name`, `sku`, `unit_price_pesewas`, `quantity`, `line_total_pesewas` | Snapshot |
| `order_events` | `order_id`, `from_status`, `to_status`, `actor_id`, `note` | Written by trigger |
| `payments` | `order_id`, `reference`, `amount_pesewas`, `status`, `channel`, `raw` | |
| `refunds` | `order_id`, `amount_pesewas`, `status`, `requested_by`, `approved_by` | Admin approval above threshold |
| `carriers` | `code` (`yango`, `speedaf`, `ghana_post_ems`), `booking_mode` (api / staff), `tracking_url_template` | |
| `delivery_zones` | `name`, `polygon` (GeoJSON), `carrier_code`, `is_active` | Accra zone → Yango |
| `carrier_rates` | `carrier_code`, `region`, `min_weight_g`, `max_weight_g`, `max_longest_side_cm`, `fee_pesewas`, `est_days_min`, `est_days_max` | Speedaf and EMS fees |
| `deliveries` | `order_id`, `carrier_code`, `status`, `external_id` (Yango claim), `waybill_number`, `tracking_url`, `quote_pesewas`, `actual_cost_pesewas`, `courier_name`, `courier_phone`, `eta`, `booked_by` | |
| `inventory_movements` | `variant_id`, `order_id`, `reason`, `quantity` (signed) | The only path for stock changes |

### Platform
| Table | Purpose |
| --- | --- |
| `webhook_events` | `unique(provider, event_id)` — makes Paystack and carrier callbacks idempotent |
| `notifications` | Outbound push / WhatsApp / SMS / email queue and log. Customers read only their push rows (the in-app inbox) |
| `audit_log` | Trigger-written log of staff changes to prices, stock, content, orders, refunds, rates, roles |

## Rules the schema enforces

- Money columns are `bigint` pesewas; `currency` fixed to `GHS` by check constraint.
- `stock_on_hand >= stock_reserved >= 0`. Available = on hand − reserved.
- Checkout reserves stock; reservation released after **30 minutes** without payment, or at once when an unpaid or on-hold order is cancelled or refunded. Units of a paid order are sold: staff add them back with a `return` movement.
- Products, pages, banners and sections have `status` (draft, scheduled, published, archived) and `publish_at`; anon and customers read only published rows.
- Soft delete (`archived_at`) for catalogue and content.

## Order state machine

```mermaid
stateDiagram-v2
  [*] --> pending_payment
  pending_payment --> paid
  pending_payment --> payment_failed
  pending_payment --> cancelled
  pending_payment --> on_hold
  pending_payment --> packing: pay on delivery (AD-27)
  payment_failed --> paid: late webhook, stock available
  payment_failed --> on_hold: late webhook, no stock
  on_hold --> paid
  on_hold --> cancelled
  on_hold --> refunded
  paid --> packing
  paid --> cancelled
  paid --> refunded
  packing --> ready_for_dispatch
  packing --> cancelled
  ready_for_dispatch --> out_for_delivery
  ready_for_dispatch --> packing
  out_for_delivery --> delivered
  out_for_delivery --> delivery_failed
  delivery_failed --> ready_for_dispatch
  delivery_failed --> refunded
  delivery_failed --> cancelled
  delivered --> refunded
  cancelled --> refunded
```

`on_hold` also covers amount mismatches on payment. Every transition writes an `order_events` row; any other transition is rejected by the trigger.

## SQL functions (service role only unless noted)

| Function | Purpose |
| --- | --- |
| `create_order(...)` | Locks variants, checks stock, reserves, prices, applies promo, inserts order + items |
| `mark_order_paid(order_id, reference, amount, currency, channel, raw)` | Checks amount/currency, commits stock, sets `paid`, creates delivery row. Idempotent |
| `release_expired_reservations()` | Releases stock for expired `pending_payment` orders |
| `record_waybill(delivery_id, waybill, actual_cost)` | Fulfilment staff (RLS-checked): marks Speedaf/EMS delivery booked |
| `adjust_stock(variant_id, quantity, reason, note)` | Catalogue managers: restock and corrections |
| `publish_scheduled_content()` | pg_cron each minute: flips `scheduled` → `published` |
| `has_role()`, `is_staff()`, `mfa_ok()`, `can()` | Used by RLS policies |
