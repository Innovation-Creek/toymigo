-- Local and staging demo data. Everything here is fake: prices, people, phone numbers,
-- the Accra zone outline and carrier rates are placeholders, not real business data.

-- Carriers --------------------------------------------------------------------
insert into public.carriers (code, name, booking_mode, tracking_url_template) values
  ('yango', 'Yango', 'api', null),
  ('speedaf', 'Speedaf Ghana', 'staff', 'https://www.speedaf.com/track?no={tracking}'),
  ('ghana_post_ems', 'EMS Ghana Post', 'staff', 'https://www.ghanapost.com.gh/track?no={tracking}');

-- Placeholder outline around central Accra (OD-4: staff redraw it in the console).
insert into public.delivery_zones (name, carrier_code, polygon) values (
  'Accra zone (placeholder)', 'yango',
  '{"type":"Polygon","coordinates":[[[-0.35,5.52],[-0.35,5.72],[-0.05,5.72],[-0.05,5.58],[-0.15,5.52],[-0.35,5.52]]]}'
);

-- Demo rates: every region × weight band. Ghana Post EMS refuses parcels over 120 cm (OD-10 demo).
insert into public.carrier_rates (carrier_code, region, min_weight_g, max_weight_g, max_longest_side_cm, fee_pesewas, est_days_min, est_days_max)
select c.code, r.region, b.min_g, b.max_g, case c.code when 'speedaf' then 160 else 120 end,
  (case c.code when 'speedaf' then b.fee else b.fee + 1000 end) + r.extra,
  r.dmin, r.dmax
from (values ('speedaf'), ('ghana_post_ems')) c (code)
cross join (values
  ('Greater Accra', 0, 1, 2), ('Central', 1000, 1, 3), ('Eastern', 1000, 1, 3), ('Volta', 1500, 2, 4),
  ('Ashanti', 1000, 1, 2), ('Western', 1500, 2, 3), ('Western North', 2500, 2, 4), ('Bono', 2000, 2, 4),
  ('Bono East', 2000, 2, 4), ('Ahafo', 2000, 2, 4), ('Oti', 3000, 3, 5), ('Northern', 3000, 2, 4),
  ('Savannah', 3500, 3, 5), ('North East', 3500, 3, 5), ('Upper East', 4000, 3, 5), ('Upper West', 4000, 3, 5)
) r (region, extra, dmin, dmax)
cross join (values (0, 10000, 6000), (10000, 30000, 12000), (30000, 60000, 22000)) b (min_g, max_g, fee);

-- Catalogue ------------------------------------------------------------------
insert into public.brands (id, slug, name) values
  ('b0000000-0000-0000-0000-000000000001', 'demo-rides', 'Demo Rides');

insert into public.categories (id, slug, name, sort_order) values
  ('c0000000-0000-0000-0000-000000000001', 'off-road', 'Off-Road', 1),
  ('c0000000-0000-0000-0000-000000000002', 'quads-and-moto', 'Quads & Moto', 2),
  ('c0000000-0000-0000-0000-000000000003', 'sports-cars', 'Sports Cars', 3);

insert into public.products (id, slug, name, brand_id, status, featured, age_min_months, age_max_months,
  max_rider_weight_kg, battery_voltage, charge_time_hours, assembly_required, safety_notes, specs, description) values
  ('a0000000-0000-0000-0000-000000000001', 'trail-buggy-utv', 'Trail Buggy UTV', 'b0000000-0000-0000-0000-000000000001',
   'published', true, 36, 96, 50, 12, 8, true, 'Adult supervision required. Use the parent remote for under-5s.',
   '{"model":"OYT-988B","seats":2,"battery":"12V 7Ah","motors":"2 × 550","drive":"Forward & reverse","features":["2.4G parent remote","Bluetooth, MP3 & USB","Seat belts","Shock absorbers"]}',
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"A two-seat buggy with a parent remote, music and lights. Demo product."}]}]}'),
  ('a0000000-0000-0000-0000-000000000002', 'thunder-quad', 'Thunder Quad', 'b0000000-0000-0000-0000-000000000001',
   'published', true, 36, 84, 35, 12, 8, false, 'Adult supervision required.',
   '{"model":"OYT-009","seats":1,"battery":"12V 7Ah","motors":"2 × 390","drive":"Forward & reverse","features":["LED lights","MP3 & USB"]}',
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"A chunky quad for little adventurers. Demo product."}]}]}'),
  ('a0000000-0000-0000-0000-000000000003', 'gt-roadster', 'GT Roadster', 'b0000000-0000-0000-0000-000000000001',
   'published', true, 24, 72, 30, 12, 8, true, 'Adult supervision required. Use the parent remote for under-5s.',
   '{"model":"OYT-2588","seats":1,"battery":"12V 7Ah","motors":"2 × 390","drive":"Forward & reverse","features":["2.4G parent remote","Gullwing doors","LED lights"]}',
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"A sports car with gullwing doors and a parent remote. Demo product."}]}]}'),
  ('a0000000-0000-0000-0000-000000000004', 'speed-moto', 'Speed Moto', 'b0000000-0000-0000-0000-000000000001',
   'published', true, 36, 96, 30, 6, 8, false, 'Use with training wheels fitted.',
   '{"model":"OYT-106","seats":1,"battery":"6V 4.5Ah","motors":"1 × 390","drive":"Forward & reverse","features":["Training wheels","Horn & music"]}',
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"A first motorbike with training wheels. Demo product."}]}]}');

insert into public.product_categories (product_id, category_id) values
  ('a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001'),
  ('a0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000002'),
  ('a0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000003'),
  ('a0000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000002');

-- Demo prices (not real ToyMigo prices).
insert into public.product_variants (id, product_id, sku, colour, price_pesewas, compare_at_pesewas,
  weight_grams, length_cm, width_cm, height_cm) values
  ('d0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'OYT-988B-BLU', 'Blue', 450000, 520000, 35000, 125, 75, 55),
  ('d0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'OYT-988B-RED', 'Red', 450000, null, 35000, 125, 75, 55),
  ('d0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002', 'OYT-009-YEL', 'Yellow', 280000, null, 18000, 100, 60, 45),
  ('d0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000003', 'OYT-2588-GRN', 'Green', 320000, null, 22000, 110, 65, 45),
  ('d0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000004', 'OYT-106-RED', 'Red', 150000, null, 9000, 90, 40, 50);

insert into public.inventory_movements (variant_id, reason, quantity, note) values
  ('d0000000-0000-0000-0000-000000000001', 'restock', 8, 'Demo stock'),
  ('d0000000-0000-0000-0000-000000000002', 'restock', 2, 'Demo stock'),
  ('d0000000-0000-0000-0000-000000000003', 'restock', 5, 'Demo stock'),
  ('d0000000-0000-0000-0000-000000000004', 'restock', 4, 'Demo stock'),
  ('d0000000-0000-0000-0000-000000000005', 'restock', 6, 'Demo stock');

insert into public.product_media (product_id, storage_path, alt, sort_order) values
  ('a0000000-0000-0000-0000-000000000001', 'trail-buggy-utv.jpg', 'Trail Buggy UTV in blue', 0),
  ('a0000000-0000-0000-0000-000000000002', 'thunder-quad.jpg', 'Thunder Quad in black and yellow', 0),
  ('a0000000-0000-0000-0000-000000000003', 'gt-roadster.jpg', 'GT Roadster in green', 0),
  ('a0000000-0000-0000-0000-000000000004', 'speed-moto.jpg', 'Speed Moto in red', 0);

insert into public.collections (id, slug, name, kind, status) values
  ('e0000000-0000-0000-0000-000000000001', 'best-sellers', 'Best Sellers', 'manual', 'published');
insert into public.collection_items (collection_id, product_id, sort_order) values
  ('e0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 1),
  ('e0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', 2),
  ('e0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 3),
  ('e0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004', 4);

insert into public.promotions (code, kind, value, min_subtotal_pesewas) values ('DEMO10', 'percent', 10, 0);

-- Content --------------------------------------------------------------------
insert into public.home_sections (kind, title, config, sort_order, status) values
  ('category_tiles', 'Shop by ride', '{}', 1, 'published'),
  ('product_rail', 'Best Sellers', '{"collectionSlug":"best-sellers","limit":8}', 2, 'published');

insert into public.announcements (message, link_url, status) values
  ('Same-day delivery in Accra with Yango', '/info/delivery', 'published');

insert into public.pages (slug, title, status, blocks) values
  ('delivery', 'Delivery', 'published', '[{"id":"b1","type":"rich_text","props":{"doc":{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Inside Accra, Yango brings your order to your door the same day. Elsewhere in Ghana, choose Speedaf Ghana or EMS Ghana Post at checkout and we text you the tracking number when it ships."}]}]}}}]'),
  ('about', 'About ToyMigo', 'published', '[{"id":"b1","type":"rich_text","props":{"doc":{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"ToyMigo is owned and operated by Direct Source Africa Limited."}]}]}}}]'),
  ('terms', 'Terms of Service', 'published', '[{"id":"b1","type":"rich_text","props":{"doc":{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"[Draft terms: have a Ghanaian lawyer review before launch.]"}]}]}}}]'),
  ('privacy', 'Privacy Policy', 'published', '[{"id":"b1","type":"rich_text","props":{"doc":{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"[Draft privacy notice under the Data Protection Act, 2012 (Act 843): have a Ghanaian lawyer review before launch.]"}]}]}}}]');

insert into public.faqs (group_name, question, answer, sort_order) values
  ('Delivery', 'How fast is delivery in Accra?', 'Yango delivers the same day for orders paid before [cut-off time].', 1),
  ('Payments', 'How can I pay?', 'Mobile Money (MTN MoMo, Telecel Cash, AT Money) or Visa and Mastercard, through Paystack.', 2);

insert into public.site_settings (key, value, is_public) values
  ('support_phone', '"+233000000000"', true),
  ('company_name', '"Direct Source Africa Limited"', true),
  ('refund_approval_threshold_pesewas', '50000', false);

-- Demo accounts (local only). Password for both: toymigo-demo
do $$
declare
  u record;
begin
  for u in select * from (values
    ('f0000000-0000-0000-0000-0000000000ad'::uuid, 'admin@toymigo.test'),
    ('f0000000-0000-0000-0000-00000000000c'::uuid, 'customer@toymigo.test')
  ) as t (id, email)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
      extensions.crypt('toymigo-demo', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now(), now());
  end loop;
end;
$$;

insert into public.staff_roles (user_id, role) values ('f0000000-0000-0000-0000-0000000000ad', 'admin');
update public.profiles set full_name = 'Ama Demo', phone = '+233200000001'
where id = 'f0000000-0000-0000-0000-00000000000c';

insert into public.addresses (user_id, label, recipient_name, recipient_phone, line1, landmark, city, region, ghanapost_gps, lat, lng, is_default) values
  ('f0000000-0000-0000-0000-00000000000c', 'Home (Accra)', 'Ama Demo', '+233200000001', '12 Demo Street, East Legon', 'Near the demo pharmacy', 'Accra', 'Greater Accra', 'GA-123-4567', 5.6350, -0.1650, true),
  ('f0000000-0000-0000-0000-00000000000c', 'Grandma (Kumasi)', 'Akosua Demo', '+233200000002', '4 Demo Road, Ahodwo', null, 'Kumasi', 'Ashanti', 'AK-039-5028', 6.6666, -1.6163, false);
