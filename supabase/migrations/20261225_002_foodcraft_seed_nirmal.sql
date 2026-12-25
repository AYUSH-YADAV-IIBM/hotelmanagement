-- ============================================================================
-- FOODCRAFT Demo Seed — Nirmal Sweets & Namkeen (Idempotent v2.0)
-- Target project: gxeyxynpeckiacluhchl ONLY
-- Notes:
--   - ALL menu products, prices, and coupons are marked is_demo = true.
--   - Phone number and opening hours are intentionally left blank (not invented).
--   - Safe to re-run multiple times without creating duplicate rows.
-- ============================================================================

-- 1. Restaurant
INSERT INTO public.foodcraft_restaurants (
  slug, name, established, address, short_location, tagline,
  currency_code, business_profile, status, is_demo
)
VALUES (
  'nirmal-sweets-namkeen',
  'Nirmal Sweets & Namkeen',
  'Since 1989',
  'Rewa Road, Manikpur, Muzaffarpur, Bihar 843126, India',
  'Rewa Road, Manikpur, Muzaffarpur',
  'Traditional Indian sweets, namkeen, bakery & quick bites',
  'INR',
  ARRAY['Indian Sweets Shop','Bakery','Fast Food','Dine-in','Quick Bites','Small Plates','Family & Kids Friendly'],
  'demo',
  true
)
ON CONFLICT (slug) DO NOTHING;

-- 2. Categories (5)
INSERT INTO public.foodcraft_categories (restaurant_id, slug, name, sort_order)
SELECT r.id, v.slug, v.name, v.sort_order
FROM public.foodcraft_restaurants r
CROSS JOIN (
  VALUES
    ('sweets', 'Sweets', 1),
    ('namkeen', 'Namkeen', 2),
    ('bakery', 'Bakery', 3),
    ('fast-food', 'Fast Food', 4),
    ('drinks', 'Drinks', 5)
) AS v(slug, name, sort_order)
WHERE r.slug = 'nirmal-sweets-namkeen'
ON CONFLICT (restaurant_id, slug) DO NOTHING;

-- 3. Dining Tables (6)
INSERT INTO public.foodcraft_tables (restaurant_id, code, seats, status)
SELECT r.id, v.code, v.seats, v.status
FROM public.foodcraft_restaurants r
CROSS JOIN (
  VALUES
    ('T-01', 4, 'Available'),
    ('T-02', 4, 'Busy'),
    ('T-03', 4, 'Available'),
    ('T-04', 4, 'Busy'),
    ('T-05', 6, 'Available'),
    ('T-06', 6, 'Available')
) AS v(code, seats, status)
WHERE r.slug = 'nirmal-sweets-namkeen'
ON CONFLICT (restaurant_id, code) DO NOTHING;

-- 4. QR Codes (6 — one per table, DEMO ONLY predictable tokens — rotate via foodcraft_rotate_qr_token() before live use!)
INSERT INTO public.foodcraft_qr_codes (restaurant_id, table_id, qr_token, target_path, is_active)
SELECT
  t.restaurant_id,
  t.id,
  'nirmal-demo-' || lower(replace(t.code, '-', '')),
  '/qr?table=' || t.code,
  true
FROM public.foodcraft_tables t
JOIN public.foodcraft_restaurants r ON r.id = t.restaurant_id
WHERE r.slug = 'nirmal-sweets-namkeen'
ON CONFLICT (table_id) DO NOTHING;

-- 5. Demo Products (14 items across all 5 categories, duplicate-safe check)
INSERT INTO public.foodcraft_products (
  restaurant_id, category_id, name, description, price, unit_label,
  prep_minutes, station, image_url, dietary_tags, modifier_groups,
  is_available, is_demo
)
SELECT
  r.id,
  c.id,
  v.name,
  v.description,
  v.price,
  v.unit_label,
  v.prep_minutes,
  v.station,
  v.image_url,
  v.dietary_tags,
  v.modifier_groups::jsonb,
  true,
  true
FROM public.foodcraft_restaurants r
CROSS JOIN (
  VALUES
    -- SWEETS
    ('sweets', 'Kaju Katli', 'Smooth diamond-cut cashew fudge lightly sweetened for festive gifting and family gatherings.', 240, '250g (demo)', 5, 'Sweet Counter', '/images/nirmal/food-showcase.jpg', ARRAY['Veg','Demo'],
      '[{"id":"mg-weight-sw1","name":"Pack Weight","type":"single","required":true,"options":[{"id":"w-250","name":"250g Box","delta":0},{"id":"w-500","name":"500g Box","delta":240},{"id":"w-1000","name":"1 kg Gift Box","delta":720}]},{"id":"mg-pack-sw1","name":"Packaging Preference","type":"single","required":false,"options":[{"id":"pk-std","name":"Regular Box","delta":0},{"id":"pk-gift","name":"Festive Gift Ribbon (demo)","delta":30}]}]'),
    ('sweets', 'Gulab Jamun', 'Soft milk-solid dumplings soaked in warm cardamom-rose sugar syrup, ideal for dine-in or small plates.', 80, '2 pcs (demo)', 6, 'Sweet Counter', '/images/nirmal/food-showcase.jpg', ARRAY['Veg','Demo'],
      '[{"id":"mg-serving-sw2","name":"Serving Style","type":"single","required":true,"options":[{"id":"srv-warm","name":"Served Warm (Dine-in)","delta":0},{"id":"srv-pack","name":"Packed with Extra Syrup","delta":0},{"id":"srv-box6","name":"Pack of 6 pcs (demo)","delta":150}]}]'),
    ('sweets', 'Motichoor Ladoo', 'Fine boondi pearls bound with aromatic cardamom and gentle sweetness, a classic Indian sweet.', 120, '250g (demo)', 5, 'Sweet Counter', '/images/nirmal/food-showcase.jpg', ARRAY['Veg','Family Favorite','Demo'],
      '[{"id":"mg-weight-sw3","name":"Pack Weight","type":"single","required":true,"options":[{"id":"w-250","name":"250g Pack","delta":0},{"id":"w-500","name":"500g Pack","delta":120},{"id":"w-1000","name":"1 kg Pack","delta":360}]}]'),

    -- NAMKEEN
    ('namkeen', 'Classic Mixture Namkeen', 'Crisp savory blend of sev, peanuts, lentils, and roasted flakes for tea-time snacking.', 90, '250g (demo)', 3, 'Namkeen Packing', '/images/nirmal/interior.jpg', ARRAY['Veg','Quick Bite','Demo'],
      '[{"id":"mg-weight-nm1","name":"Pack Size","type":"single","required":true,"options":[{"id":"nm-250","name":"250g Pouch","delta":0},{"id":"nm-500","name":"500g Pouch","delta":85}]},{"id":"mg-spice-nm1","name":"Taste Preference","type":"single","required":true,"options":[{"id":"sp-classic","name":"Classic Mild","delta":0},{"id":"sp-chatpata","name":"Chatpata Tangy","delta":0}]}]'),
    ('namkeen', 'Khatta Meetha & Bhujia Combo', 'Sweet-and-savory crunchy namkeen paired with crisp spiced bhujia for sharing at home.', 110, 'Combo Pack (demo)', 3, 'Namkeen Packing', '/images/nirmal/interior.jpg', ARRAY['Veg','Shareable','Demo'],
      '[{"id":"mg-combo-nm2","name":"Combo Size","type":"single","required":true,"options":[{"id":"cb-reg","name":"Standard (2 x 150g)","delta":0},{"id":"cb-fam","name":"Family (2 x 300g)","delta":100}]}]'),
    ('namkeen', 'Roasted Peanuts & Masala Chana', 'Lightly spiced crunchy peanuts and dry-roasted chana ideal for quick evening bites.', 60, '200g (demo)', 3, 'Namkeen Packing', '/images/nirmal/interior.jpg', ARRAY['Veg','Demo'],
      '[{"id":"mg-spice-nm3","name":"Seasoning","type":"single","required":true,"options":[{"id":"s-salted","name":"Lightly Salted","delta":0},{"id":"s-masala","name":"Desi Masala","delta":0}]}]'),

    -- BAKERY
    ('bakery', 'Cream Pastry Slice', 'Soft sponge pastry layered with lightly whipped cream — a kids-friendly bakery favorite.', 55, '1 slice (demo)', 4, 'Bakery & Oven', '/images/nirmal/food-showcase.jpg', ARRAY['Veg','Kids Friendly','Demo'],
      '[{"id":"mg-flavour-bk1","name":"Flavor Choice","type":"single","required":true,"options":[{"id":"fl-pine","name":"Pineapple","delta":0},{"id":"fl-choc","name":"Chocolate","delta":10},{"id":"fl-bscotch","name":"Butterscotch","delta":10}]}]'),
    ('bakery', 'Celebration Cake (Eggless)', 'Fresh cream bakery cake sample listing for birthdays and family occasions.', 450, '500g (demo)', 15, 'Bakery & Oven', '/images/nirmal/food-showcase.jpg', ARRAY['Eggless','Veg','Demo'],
      '[{"id":"mg-weight-bk2","name":"Cake Weight","type":"single","required":true,"options":[{"id":"ck-500","name":"500g (Half kg)","delta":0},{"id":"ck-1000","name":"1 kg Full Cake","delta":400}]},{"id":"mg-flavour-bk2","name":"Cake Flavor","type":"single","required":true,"options":[{"id":"ck-vanilla","name":"Classic Vanilla","delta":0},{"id":"ck-bf","name":"Black Forest","delta":50},{"id":"ck-pine","name":"Pineapple Cream","delta":0}]}]'),
    ('bakery', 'Veg Puff Patties', 'Flaky golden baked puff pastry filled with warmly spiced potato and pea stuffing.', 30, '1 pc (demo)', 5, 'Bakery & Oven', '/images/nirmal/food-showcase.jpg', ARRAY['Veg','Quick Bite','Demo'],
      '[{"id":"mg-qty-bk3","name":"Serve Option","type":"single","required":true,"options":[{"id":"pf-single","name":"Warm with Tomato Ketchup","delta":0},{"id":"pf-chutney","name":"With Green Chutney (demo)","delta":10}]}]'),

    -- FAST FOOD
    ('fast-food', 'Veg Chowmein / Hakka Noodles', 'Wok-tossed noodles with crisp seasonal vegetables and mild or spicy savory seasoning.', 110, 'Half/Full (demo)', 12, 'Fast Food & Chaat', '/images/dish-pasta.jpg', ARRAY['Veg','Small Plates','Demo'],
      '[{"id":"mg-portion-ff1","name":"Plate Size","type":"single","required":true,"options":[{"id":"pt-half","name":"Half Plate","delta":0},{"id":"pt-full","name":"Full Plate","delta":60}]},{"id":"mg-spice-ff1","name":"Spice Level","type":"single","required":true,"options":[{"id":"sp-mild","name":"Kids Mild","delta":0},{"id":"sp-med","name":"Medium","delta":0},{"id":"sp-spicy","name":"Spicy","delta":0}]}]'),
    ('fast-food', 'Crispy Veg Burger', 'Golden vegetable patty with fresh crunch, creamy mayo, and toasted bun — built for quick family bites.', 85, '1 pc (demo)', 10, 'Fast Food & Chaat', '/images/dish-burger.jpg', ARRAY['Veg','Kids Friendly','Demo'],
      '[{"id":"mg-addons-ff2","name":"Add-ons (Demo)","type":"multiple","required":false,"options":[{"id":"ad-cheese","name":"Cheese Slice","delta":20},{"id":"ad-fries","name":"Small Salted Fries","delta":50}]}]'),
    ('fast-food', 'Samosa Chaat / Quick Plate', 'Crisp snack plate topped with tangy chutneys, curd, sev, and light chaat spices for dine-in.', 70, '1 plate (demo)', 8, 'Fast Food & Chaat', '/images/dish-bowl.jpg', ARRAY['Veg','Quick Bite','Demo'],
      '[{"id":"mg-style-ff3","name":"Chutney Preference","type":"single","required":true,"options":[{"id":"ch-both","name":"Sweet & Green Chutney","delta":0},{"id":"ch-mild","name":"Less Spicy","delta":0}]}]'),

    -- DRINKS
    ('drinks', 'Sweet Lassi', 'Chilled thick yogurt drink lightly sweetened — refreshing with snacks and quick bites.', 50, '1 glass (demo)', 4, 'Drinks Counter', '/images/nirmal/food-showcase.jpg', ARRAY['Veg','Demo'],
      '[{"id":"mg-sweet-dr1","name":"Sweetness","type":"single","required":true,"options":[{"id":"sw-reg","name":"Regular","delta":0},{"id":"sw-less","name":"Less Sugar","delta":0}]}]'),
    ('drinks', 'Cold Coffee', 'Smooth chilled coffee blended with milk and light cream — popular with kids and families.', 70, '1 glass (demo)', 5, 'Drinks Counter', '/images/nirmal/food-showcase.jpg', ARRAY['Veg','Demo'],
      '[{"id":"mg-ice-dr2","name":"Serving Style","type":"single","required":true,"options":[{"id":"ic-std","name":"Regular Chilled","delta":0},{"id":"ic-cream","name":"With Ice Cream (demo)","delta":20}]}]')
) AS v(cat_slug, name, description, price, unit_label, prep_minutes, station, image_url, dietary_tags, modifier_groups)
JOIN public.foodcraft_categories c
  ON c.restaurant_id = r.id AND c.slug = v.cat_slug
WHERE r.slug = 'nirmal-sweets-namkeen'
  AND NOT EXISTS (
    SELECT 1 FROM public.foodcraft_products p
    WHERE p.restaurant_id = r.id AND p.name = v.name
  );

-- 6. Sample Demo Coupons (expires_at = NULL, max_uses = NULL for demo)
INSERT INTO public.foodcraft_coupons (
  restaurant_id, code, label, discount_type, discount_value, min_total,
  expires_at, max_uses, used_count, is_active
)
SELECT r.id, v.code, v.label, v.discount_type, v.discount_value, v.min_total, NULL, NULL, 0, true
FROM public.foodcraft_restaurants r
CROSS JOIN (
  VALUES
    ('DEMO10', '10% off demo order', 'percent', 10, 0),
    ('WELCOME50', '₹50 off orders above ₹200 (demo)', 'flat', 50, 200)
) AS v(code, label, discount_type, discount_value, min_total)
WHERE r.slug = 'nirmal-sweets-namkeen'
ON CONFLICT (restaurant_id, code) DO NOTHING;

-- 7. Demo Subscription
INSERT INTO public.foodcraft_subscriptions (restaurant_id, plan_name, status, monthly_fee)
SELECT r.id, 'Growth', 'demo', 0
FROM public.foodcraft_restaurants r
WHERE r.slug = 'nirmal-sweets-namkeen'
ON CONFLICT (restaurant_id) DO NOTHING;
