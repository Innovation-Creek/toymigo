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
  ('terms', 'Terms of Service', 'published', '[{"id": "b1", "type": "rich_text", "props": {"doc": {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "These terms apply when you use the ToyMigo app to browse and buy ride-on toys. ToyMigo is owned and operated by "}, {"type": "text", "text": "Direct Source Africa Limited", "marks": [{"type": "bold"}]}, {"type": "text", "text": " (“we”, “us”), a company registered in Ghana. By creating an account or placing an order, you agree to these terms."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "1. Your account"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "You must be 18 or older to create an account and place orders. ToyMigo is for parents and guardians shopping for children; children should not hold accounts. You sign in with a phone number we verify by SMS. Keep your phone and codes private, as you''re responsible for orders placed from your account."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "2. Orders and prices"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Prices are shown in Ghana cedis (GH₵) and include [VAT and applicable levies]. Your order is confirmed once payment succeeds and we send you a confirmation. If an item is out of stock or was priced in error, we''ll contact you and offer a replacement or a full refund."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "3. Payment"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Payments are processed securely by Paystack using Mobile Money or Visa and Mastercard cards. ToyMigo never sees or stores your card number or Mobile Money PIN."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "4. Delivery"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Each order is delivered by one courier: Yango within Accra, or Speedaf Ghana or EMS Ghana Post (your choice) elsewhere in Ghana. Delivery fees and estimated times are shown at checkout before you pay. Please check your parcel on arrival. Ownership and risk pass to you on delivery."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "5. Returns and refunds"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Report damaged, wrong or incomplete items within 48 hours of delivery, with photos, and faults within 30 days. Unused items in their original box can be returned within 7 days for a change of mind, at your cost. Refunds go back to your original payment method within 5 working days of the item reaching us. Full details are in our Returns & refunds policy."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "6. Safe play"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Ride-on toys need adult supervision at all times. Follow the age, weight and charging guidance in the product manual, use the parent remote for young children, and ride only on safe, flat ground away from roads, water and stairs."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "7. Warranty"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Ride-ons come with a [X-month] warranty against manufacturing defects. It does not cover misuse, water damage, or normal wear and tear."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "8. Our responsibility"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "To the extent Ghanaian law allows, we are not liable for indirect losses, or for harm caused by misuse or unsupervised use. Nothing in these terms limits the rights you have as a consumer under Ghanaian law."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "9. Changes to these terms"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "We may update these terms from time to time. We''ll tell you in the app before important changes take effect. The date at the top shows the current version."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "10. Governing law and contact"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "These terms are governed by the laws of the Republic of Ghana. Your privacy is covered in our Privacy Policy."}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Direct Source Africa Limited", "marks": [{"type": "bold"}]}]}, {"type": "paragraph", "content": [{"type": "text", "text": "[Registered address]"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "[Email address] · 055 834 6251"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "www.directsourceafrica.com"}]}]}}}]'),
  ('privacy', 'Privacy Policy', 'published', '[{"id": "b1", "type": "rich_text", "props": {"doc": {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Direct Source Africa Limited", "marks": [{"type": "bold"}]}, {"type": "text", "text": ", owner of ToyMigo, is responsible for the personal data you share in this app. We handle it in line with Ghana''s Data Protection Act, 2012 (Act 843). In short: we collect only what we need to sell and deliver your toys, and "}, {"type": "text", "text": "we never sell your data", "marks": [{"type": "bold"}]}, {"type": "text", "text": "."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "1. What we collect"}]}, {"type": "bulletList", "content": [{"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Account details:", "marks": [{"type": "bold"}]}, {"type": "text", "text": " your name, verified phone number and, if you add it, your email."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Delivery details:", "marks": [{"type": "bold"}]}, {"type": "text", "text": " addresses, GhanaPost GPS codes and map pins."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Orders:", "marks": [{"type": "bold"}]}, {"type": "text", "text": " what you buy, payment status and Paystack references."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Optional preferences:", "marks": [{"type": "bold"}]}, {"type": "text", "text": " your children''s age groups (never their names), wishlist and alerts."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "App data:", "marks": [{"type": "bold"}]}, {"type": "text", "text": " device type, app version and basic usage, to keep the app working well."}]}]}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "2. Payments"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Payments are handled by Paystack. We receive confirmation that you paid and a payment reference. We never receive your full card number, card security code or Mobile Money PIN."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "3. How we use it"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "To verify your account, process and deliver orders, send receipts and delivery updates, handle returns and support, prevent fraud, and improve the app. We send offers and new-arrival alerts "}, {"type": "text", "text": "only if you opt in", "marks": [{"type": "bold"}]}, {"type": "text", "text": ", and you can switch them off any time in Settings."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "4. Who we share it with"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Only what each partner needs to do its job:"}]}, {"type": "bulletList", "content": [{"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Paystack", "marks": [{"type": "bold"}]}, {"type": "text", "text": ": to process your payment."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Your order''s courier", "marks": [{"type": "bold"}]}, {"type": "text", "text": ": Yango in Accra, or Speedaf Ghana or EMS Ghana Post elsewhere. Only that one courier gets your name, phone and delivery address."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "SMS and hosting providers", "marks": [{"type": "bold"}]}, {"type": "text", "text": ": to send codes and run the app."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "AI assistant provider", "marks": [{"type": "bold"}]}, {"type": "text", "text": ": if you use Ask ToyMigo, our shopping assistant, your questions are sent to our AI provider (Anthropic, Google or OpenRouter) to write the answers. On our website and app we do not keep the chats. On Telegram we keep the last 20 messages of your chat for 7 days so the assistant can follow the conversation, then delete them; send /new to clear it sooner."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Authorities", "marks": [{"type": "bold"}]}, {"type": "text", "text": ": only where Ghanaian law requires it."}]}]}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "5. Children''s privacy"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "ToyMigo is for adults buying for children. We don''t knowingly collect data from children. If you add your little ones'' age groups, we use them only to suggest suitable rides."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "6. How long we keep it"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "We keep account data while your account is open. We keep order and payment records for [X years] to meet tax and accounting rules, then delete or anonymise them."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "7. Keeping it safe"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "We use encryption in transit, access controls and trusted providers. Some providers may store data on servers outside Ghana. Where they do, we require them to protect it to a similar standard."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "8. Your rights"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "You can ask to see, correct or delete your data, and object to marketing. Edit most details in My Profile, or use “Delete my account” in Settings. If you''re unhappy with how we handle your data, you can complain to Ghana''s Data Protection Commission."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "9. Contact us"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Questions about your data, or a request? Get in touch:"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Direct Source Africa Limited", "marks": [{"type": "bold"}]}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Attn: Data Protection"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "[Registered address]"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "[Privacy email] · 055 834 6251"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "www.directsourceafrica.com"}]}]}}}]'),
  ('returns', 'Returns & refunds', 'published', '[{"id": "b1", "type": "rich_text", "props": {"doc": {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "We want every ride to arrive ready for play. If something isn''t right, here''s what we''ll do."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Arrived damaged, wrong or with parts missing"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Tell us within "}, {"type": "text", "text": "48 hours", "marks": [{"type": "bold"}]}, {"type": "text", "text": " of delivery, with photos of the toy and the box. We''ll collect it at our cost and send a replacement, or refund you in full, including the delivery fee. You choose."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Stopped working"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "If your toy develops a fault within "}, {"type": "text", "text": "30 days", "marks": [{"type": "bold"}]}, {"type": "text", "text": " of delivery, we''ll repair it, replace it or refund it in full, and collect it at our cost. This doesn''t cover misuse, water damage or normal wear and tear. After 30 days, the manufacturer''s warranty applies where there is one."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Changed your mind"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "You can return a toy within "}, {"type": "text", "text": "7 days", "marks": [{"type": "bold"}]}, {"type": "text", "text": " of delivery if it''s unused (not ridden), complete, and in its original box."}]}, {"type": "bulletList", "content": [{"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "You pay to send it back. You can drop it at Speedaf or EMS Ghana Post, or we can collect it and take the collection cost off your refund."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "We refund the price of the toy. The original delivery fee isn''t refunded."}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Items marked "}, {"type": "text", "text": "Final sale", "marks": [{"type": "bold"}]}, {"type": "text", "text": " can''t be returned for a change of mind. If they arrive damaged or develop a fault, the rules above still apply."}]}]}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "How to start a return"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Contact us with your order number (it starts with TM-) and photos if something is damaged or faulty:"}]}, {"type": "bulletList", "content": [{"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "055 834 6251"}]}]}, {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "[Email address]"}]}]}]}, {"type": "paragraph", "content": [{"type": "text", "text": "We''ll reply within [1 working day] with the next steps."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Your refund"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "We refund to the way you paid (Mobile Money or card) through Paystack, within "}, {"type": "text", "text": "5 working days", "marks": [{"type": "bold"}]}, {"type": "text", "text": " of the toy reaching us and being checked. We''ll tell you when it''s been sent. Your bank or network may take a few more days to show it."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Your rights"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "This policy doesn''t affect your rights as a consumer under Ghanaian law."}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Direct Source Africa Limited · [Registered address]"}]}]}}}]'),
  ('help', 'Help & support', 'published', '[{"id": "b1", "type": "rich_text", "props": {"doc": {"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "We''re here to help with orders, delivery, payments and returns."}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Contact ToyMigo"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Direct Source Africa Limited", "marks": [{"type": "bold"}]}]}, {"type": "paragraph", "content": [{"type": "text", "text": "[Email address] · 055 834 6251"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "www.directsourceafrica.com"}]}, {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "About your order"}]}, {"type": "paragraph", "content": [{"type": "text", "text": "Have your order number (TM-…) ready. You''ll find it under Profile → My orders."}]}]}}}]');

insert into public.faqs (group_name, question, answer, sort_order) values
  ('Delivery', 'How fast is delivery in Accra?', 'Yango delivers the same day for orders paid before [cut-off time].', 1),
  ('Payments', 'How can I pay?', 'Mobile Money (MTN MoMo, Telecel Cash, AT Money) or Visa and Mastercard, through Paystack.', 2);

insert into public.site_settings (key, value, is_public) values
  ('support_phone', '"+233558346251"', true),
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
