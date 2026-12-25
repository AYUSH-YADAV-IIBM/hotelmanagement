-- ============================================================================
-- FOODCRAFT Multi-Tenant Restaurant Platform — Hardened Schema Migration
-- Target project: gxeyxynpeckiacluhchl (https://gxeyxynpeckiacluhchl.supabase.co)
-- Version: 2.1 (Pre-deployment review fixes applied — local file only)
-- Safety:
--   - Uses ONLY the `foodcraft_` prefix and `foodcraft_private` schema.
--   - Non-destructive: never drops, alters, or modifies unrelated public tables/functions.
--   - Fully idempotent: safe to re-run without duplicate object errors.
--   - Row Level Security (RLS) enabled on ALL 14 tables.
--   - Zero reliance on auth.role() or user-editable user_metadata.
-- DO NOT execute until approved by the project owner.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS foodcraft_private;
REVOKE ALL ON SCHEMA foodcraft_private FROM PUBLIC, anon;

-- ============================================================================
-- 1. TABLES (All 14 tables with tenant-safe composite unique keys & FKs)
-- ============================================================================

-- 1.1 Restaurants (Tenants)
CREATE TABLE IF NOT EXISTS public.foodcraft_restaurants (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  established       TEXT,
  address           TEXT NOT NULL DEFAULT '',
  short_location    TEXT NOT NULL DEFAULT '',
  tagline           TEXT NOT NULL DEFAULT '',
  phone             TEXT NOT NULL DEFAULT '',
  operating_hours   TEXT NOT NULL DEFAULT '',
  delivery_status   TEXT NOT NULL DEFAULT 'Not specified',
  whatsapp_number   TEXT NOT NULL DEFAULT '',
  about_note        TEXT NOT NULL DEFAULT '',
  currency_code     CHAR(3) NOT NULL DEFAULT 'INR',
  business_profile  TEXT[] NOT NULL DEFAULT '{}',
  branding_json     JSONB NOT NULL DEFAULT '{"primaryColor":"#132238","accentColor":"#E06D3B","backgroundColor":"#FAF6F0"}'::jsonb,
  photos_json       JSONB NOT NULL DEFAULT '{}'::jsonb,
  status            TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('demo', 'active', 'suspended')),
  is_demo           BOOLEAN NOT NULL DEFAULT false,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.2 User Profiles (linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.foodcraft_profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name       TEXT NOT NULL DEFAULT '',
  phone           TEXT,
  is_super_admin  BOOLEAN NOT NULL DEFAULT false, -- Protected by column grants + trigger
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.3 Staff Memberships & Roles (per restaurant)
CREATE TABLE IF NOT EXISTS public.foodcraft_staff (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name            TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'kitchen'
                  CHECK (role IN ('owner', 'manager', 'kitchen', 'cashier', 'waiter')),
  status          TEXT NOT NULL DEFAULT 'active'
                  CHECK (status IN ('invited', 'active', 'inactive')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, user_id)
);

-- 1.4 Categories
CREATE TABLE IF NOT EXISTS public.foodcraft_categories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  slug            TEXT NOT NULL,
  name            TEXT NOT NULL,
  sort_order      INT NOT NULL DEFAULT 0,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, slug),
  UNIQUE (restaurant_id, id)
);

-- 1.5 Products (Menu Items)
CREATE TABLE IF NOT EXISTS public.foodcraft_products (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id     UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  category_id       UUID,
  name              TEXT NOT NULL,
  description       TEXT NOT NULL DEFAULT '',
  price             NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  unit_label        TEXT NOT NULL DEFAULT '',
  prep_minutes      INT NOT NULL DEFAULT 10,
  station           TEXT NOT NULL DEFAULT 'Fast Food & Chaat',
  image_url         TEXT NOT NULL DEFAULT '',
  dietary_tags      TEXT[] NOT NULL DEFAULT '{}',
  modifier_groups   JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_available      BOOLEAN NOT NULL DEFAULT true,
  is_demo           BOOLEAN NOT NULL DEFAULT false,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, id),
  CONSTRAINT fk_fc_products_cat_tenant
    FOREIGN KEY (restaurant_id, category_id)
    REFERENCES public.foodcraft_categories(restaurant_id, id)
    ON DELETE SET NULL (category_id)
);

-- 1.6 Dining Tables
CREATE TABLE IF NOT EXISTS public.foodcraft_tables (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  code            TEXT NOT NULL,
  seats           INT NOT NULL DEFAULT 4 CHECK (seats > 0),
  status          TEXT NOT NULL DEFAULT 'Available'
                  CHECK (status IN ('Available', 'Busy', 'Reserved')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, code),
  UNIQUE (restaurant_id, id)
);

-- 1.7 QR Codes (one unique token per table, tenant-isolated FK)
CREATE TABLE IF NOT EXISTS public.foodcraft_qr_codes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  table_id        UUID NOT NULL,
  qr_token        TEXT NOT NULL UNIQUE,
  target_path     TEXT NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (table_id),
  CONSTRAINT fk_fc_qr_table_tenant
    FOREIGN KEY (restaurant_id, table_id)
    REFERENCES public.foodcraft_tables(restaurant_id, id)
    ON DELETE CASCADE
);

-- 1.8 Orders
CREATE TABLE IF NOT EXISTS public.foodcraft_orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  table_id        UUID,
  order_number    TEXT NOT NULL,
  table_code      TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'New'
                  CHECK (status IN ('New', 'Preparing', 'Ready', 'Completed', 'Cancelled')),
  station         TEXT NOT NULL DEFAULT 'Fast Food & Chaat',
  priority        TEXT NOT NULL DEFAULT 'normal'
                  CHECK (priority IN ('normal', 'rush')),
  coupon_code     TEXT,
  subtotal        NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount        NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total           NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  is_demo         BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, id),
  CONSTRAINT fk_fc_orders_table_tenant
    FOREIGN KEY (restaurant_id, table_id)
    REFERENCES public.foodcraft_tables(restaurant_id, id)
    ON DELETE SET NULL (table_id)
);

-- 1.9 Order Items
CREATE TABLE IF NOT EXISTS public.foodcraft_order_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id     UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  order_id          UUID NOT NULL,
  product_id        UUID,
  product_name      TEXT NOT NULL,
  quantity          INT NOT NULL CHECK (quantity > 0),
  unit_price        NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  line_total        NUMERIC(10, 2) NOT NULL CHECK (line_total >= 0),
  selected_options  JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes             TEXT NOT NULL DEFAULT '',
  CONSTRAINT fk_fc_oi_order_tenant
    FOREIGN KEY (restaurant_id, order_id)
    REFERENCES public.foodcraft_orders(restaurant_id, id)
    ON DELETE CASCADE,
  CONSTRAINT fk_fc_oi_product_tenant
    FOREIGN KEY (restaurant_id, product_id)
    REFERENCES public.foodcraft_products(restaurant_id, id)
    ON DELETE SET NULL (product_id)
);

-- 1.10 Payments (Placeholder records — no live gateway connected yet)
CREATE TABLE IF NOT EXISTS public.foodcraft_payments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id       UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  order_id            UUID,
  provider            TEXT NOT NULL DEFAULT 'not_connected',
  provider_payment_id TEXT,
  amount              NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  currency_code       CHAR(3) NOT NULL DEFAULT 'INR',
  status              TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_fc_payments_order_tenant
    FOREIGN KEY (restaurant_id, order_id)
    REFERENCES public.foodcraft_orders(restaurant_id, id)
    ON DELETE SET NULL (order_id)
);

-- 1.11 Stock
CREATE TABLE IF NOT EXISTS public.foodcraft_stock (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  quantity_text   TEXT NOT NULL DEFAULT '',
  level           TEXT NOT NULL DEFAULT 'Healthy'
                  CHECK (level IN ('Healthy', 'Low', 'Out')),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.12 Coupons
CREATE TABLE IF NOT EXISTS public.foodcraft_coupons (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  code            TEXT NOT NULL,
  label           TEXT NOT NULL,
  discount_type   TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
  discount_value  NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  min_total       NUMERIC(10, 2) NOT NULL DEFAULT 0,
  expires_at      TIMESTAMPTZ,
  max_uses        INT CHECK (max_uses IS NULL OR max_uses > 0),
  used_count      INT NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, code)
);

-- Safe column additions if table already existed from an earlier draft
ALTER TABLE public.foodcraft_coupons ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
ALTER TABLE public.foodcraft_coupons ADD COLUMN IF NOT EXISTS max_uses INT CHECK (max_uses IS NULL OR max_uses > 0);
ALTER TABLE public.foodcraft_coupons ADD COLUMN IF NOT EXISTS used_count INT NOT NULL DEFAULT 0 CHECK (used_count >= 0);

-- 1.13 Notifications (Future WhatsApp Templates & Outbox)
CREATE TABLE IF NOT EXISTS public.foodcraft_notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  channel         TEXT NOT NULL DEFAULT 'whatsapp'
                  CHECK (channel IN ('whatsapp', 'sms', 'email')),
  event_key       TEXT NOT NULL,
  template_body   TEXT NOT NULL,
  recipient       TEXT,
  status          TEXT NOT NULL DEFAULT 'not_connected'
                  CHECK (status IN ('not_connected', 'queued', 'sent', 'failed')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.14 Subscriptions (SaaS Plans per Restaurant)
CREATE TABLE IF NOT EXISTS public.foodcraft_subscriptions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  plan_name       TEXT NOT NULL DEFAULT 'Starter'
                  CHECK (plan_name IN ('Starter', 'Growth', 'Pro')),
  status          TEXT NOT NULL DEFAULT 'demo'
                  CHECK (status IN ('demo', 'trial', 'active', 'past_due', 'canceled')),
  monthly_fee     NUMERIC(10, 2) NOT NULL DEFAULT 0,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id)
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_fc_products_rest_cat  ON public.foodcraft_products (restaurant_id, category_id);
CREATE INDEX IF NOT EXISTS idx_fc_orders_rest_status ON public.foodcraft_orders (restaurant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fc_order_items_order  ON public.foodcraft_order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_fc_staff_user         ON public.foodcraft_staff (user_id, restaurant_id);
CREATE INDEX IF NOT EXISTS idx_fc_tables_rest        ON public.foodcraft_tables (restaurant_id);
CREATE INDEX IF NOT EXISTS idx_fc_stock_rest         ON public.foodcraft_stock (restaurant_id);

-- ============================================================================
-- 3. PRIVATE HELPER FUNCTIONS (No RLS recursion, empty search_path)
-- ============================================================================

CREATE OR REPLACE FUNCTION foodcraft_private.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.foodcraft_profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_super_admin = true
  );
$$;

CREATE OR REPLACE FUNCTION foodcraft_private.is_staff_of(p_restaurant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.foodcraft_staff s
    WHERE s.restaurant_id = p_restaurant_id
      AND s.user_id = (SELECT auth.uid())
      AND s.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION foodcraft_private.is_manager_of(p_restaurant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.foodcraft_staff s
    WHERE s.restaurant_id = p_restaurant_id
      AND s.user_id = (SELECT auth.uid())
      AND s.status = 'active'
      AND s.role IN ('owner', 'manager')
  );
$$;

CREATE OR REPLACE FUNCTION foodcraft_private.is_owner_of(p_restaurant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.foodcraft_staff s
    WHERE s.restaurant_id = p_restaurant_id
      AND s.user_id = (SELECT auth.uid())
      AND s.status = 'active'
      AND s.role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION foodcraft_private.can_update_order_status(p_restaurant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.foodcraft_staff s
    WHERE s.restaurant_id = p_restaurant_id
      AND s.user_id = (SELECT auth.uid())
      AND s.status = 'active'
      AND s.role IN ('owner', 'manager', 'kitchen', 'cashier')
  );
$$;

-- Restrict private helper functions: no PUBLIC or anon access
REVOKE ALL ON FUNCTION foodcraft_private.is_super_admin()                  FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION foodcraft_private.is_staff_of(UUID)                 FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION foodcraft_private.is_manager_of(UUID)               FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION foodcraft_private.is_owner_of(UUID)                 FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION foodcraft_private.can_update_order_status(UUID)     FROM PUBLIC, anon;

GRANT USAGE ON SCHEMA foodcraft_private TO authenticated;
GRANT EXECUTE ON FUNCTION foodcraft_private.is_super_admin()              TO authenticated;
GRANT EXECUTE ON FUNCTION foodcraft_private.is_staff_of(UUID)             TO authenticated;
GRANT EXECUTE ON FUNCTION foodcraft_private.is_manager_of(UUID)           TO authenticated;
GRANT EXECUTE ON FUNCTION foodcraft_private.is_owner_of(UUID)             TO authenticated;
GRANT EXECUTE ON FUNCTION foodcraft_private.can_update_order_status(UUID) TO authenticated;

-- ============================================================================
-- 4. GUARD TRIGGERS (Defense in depth against privilege & price tampering)
-- ============================================================================

-- 4.1 Prevent users from ever changing is_super_admin on foodcraft_profiles
CREATE OR REPLACE FUNCTION foodcraft_private.guard_profile_super_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.is_super_admin IS DISTINCT FROM OLD.is_super_admin
     AND NOT foodcraft_private.is_super_admin() THEN
    RAISE EXCEPTION 'Not allowed to modify is_super_admin';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_fc_guard_profile_super_admin ON public.foodcraft_profiles;
CREATE TRIGGER trg_fc_guard_profile_super_admin
  BEFORE UPDATE ON public.foodcraft_profiles
  FOR EACH ROW
  EXECUTE FUNCTION foodcraft_private.guard_profile_super_admin();

-- 4.2 Prevent kitchen/cashier/owner from altering order financial or identity fields.
-- Allows internal recalculation ONLY when called from the SECURITY DEFINER order RPC
-- (where current_user is the definer role, NOT 'anon'/'authenticated') AND the
-- transaction-local flag foodcraft.internal_order_calc is 'true'.
CREATE OR REPLACE FUNCTION foodcraft_private.guard_order_financials()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF pg_catalog.current_setting('foodcraft.internal_order_calc', true) = 'true'
     AND current_user NOT IN ('anon', 'authenticated') THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  IF NOT foodcraft_private.is_super_admin() THEN
    IF NEW.restaurant_id IS DISTINCT FROM OLD.restaurant_id
       OR NEW.table_id IS DISTINCT FROM OLD.table_id
       OR NEW.table_code IS DISTINCT FROM OLD.table_code
       OR NEW.order_number IS DISTINCT FROM OLD.order_number
       OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
       OR NEW.discount IS DISTINCT FROM OLD.discount
       OR NEW.total IS DISTINCT FROM OLD.total
       OR NEW.coupon_code IS DISTINCT FROM OLD.coupon_code
       OR NEW.is_demo IS DISTINCT FROM OLD.is_demo THEN
      RAISE EXCEPTION 'Only order status and priority may be updated by staff';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_fc_guard_order_financials ON public.foodcraft_orders;
CREATE TRIGGER trg_fc_guard_order_financials
  BEFORE UPDATE ON public.foodcraft_orders
  FOR EACH ROW
  EXECUTE FUNCTION foodcraft_private.guard_order_financials();

REVOKE ALL ON FUNCTION foodcraft_private.guard_profile_super_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION foodcraft_private.guard_order_financials()  FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 5. SECURE SERVER-SIDE ORDER CREATION RPC
--    - Derives restaurant_id & table ONLY from qr_token (never trusts client).
--    - Recalculates product prices & modifier deltas from DB.
--    - Enforces required, single-select, and multi-select modifier rules.
--    - Validates coupon expiry & usage limits atomically (row lock).
--    - Forces status = 'New', priority = 'normal'.
--    - Uses transaction-local internal flag (reset immediately after UPDATE).
--
--    PRODUCTION RATE LIMITING REQUIREMENT (NOT IMPLEMENTED IN SQL):
--    Before public launch, place this RPC behind a rate-limited Edge Function
--    or API gateway (e.g. max requests per IP and per QR token per minute)
--    to prevent anonymous order spam.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.foodcraft_place_order(
  p_qr_token    TEXT,
  p_items       JSONB,
  p_coupon_code TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_restaurant_id     UUID;
  v_table_id          UUID;
  v_table_code        TEXT;
  v_is_demo           BOOLEAN;
  v_order_id          UUID;
  v_order_number      TEXT;
  v_subtotal          NUMERIC(10, 2) := 0;
  v_discount          NUMERIC(10, 2) := 0;
  v_total             NUMERIC(10, 2) := 0;
  v_coupon_applied    TEXT := NULL;
  v_first_station     TEXT := 'Fast Food & Chaat';
  v_station_set       BOOLEAN := false;
  v_coupon_rec        RECORD;
  v_item              JSONB;
  v_product_rec       RECORD;
  v_qty               INT;
  v_opt_delta         NUMERIC(10, 2);
  v_opt_id            TEXT;
  v_group             JSONB;
  v_opt               JSONB;
  v_group_match_count INT;
  v_unit_price        NUMERIC(10, 2);
  v_line_total        NUMERIC(10, 2);
  v_note              TEXT;
  v_selected_ids      JSONB;
  v_validated_opts    JSONB;
BEGIN
  -- 1. Resolve restaurant & table exclusively from active QR token
  SELECT q.restaurant_id, q.table_id, t.code, r.is_demo
    INTO v_restaurant_id, v_table_id, v_table_code, v_is_demo
  FROM public.foodcraft_qr_codes q
  JOIN public.foodcraft_tables t
    ON t.restaurant_id = q.restaurant_id AND t.id = q.table_id
  JOIN public.foodcraft_restaurants r
    ON r.id = q.restaurant_id
  WHERE q.qr_token = p_qr_token
    AND q.is_active = true
    AND r.status IN ('active', 'demo');

  IF v_restaurant_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or inactive QR code';
  END IF;

  -- 2. Validate items array
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  IF jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Too many items in a single order';
  END IF;

  -- 3. Create order header first with status forced to 'New'
  v_order_number := 'NS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.foodcraft_orders (
    restaurant_id, table_id, order_number, table_code,
    status, station, priority, subtotal, discount, total, is_demo
  )
  VALUES (
    v_restaurant_id, v_table_id, v_order_number, v_table_code,
    'New', v_first_station, 'normal', 0, 0, 0, v_is_demo
  )
  RETURNING id INTO v_order_id;

  -- 4. Validate each item, modifier rules, and compute authoritative prices from DB
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := COALESCE((v_item->>'quantity')::INT, 0);
    IF v_qty < 1 OR v_qty > 50 THEN
      RAISE EXCEPTION 'Invalid quantity for item';
    END IF;

    SELECT p.id, p.name, p.price, p.station, p.modifier_groups
      INTO v_product_rec
    FROM public.foodcraft_products p
    WHERE p.id = (v_item->>'product_id')::UUID
      AND p.restaurant_id = v_restaurant_id
      AND p.is_available = true;

    IF v_product_rec.id IS NULL THEN
      RAISE EXCEPTION 'Product not available for this restaurant';
    END IF;

    IF NOT v_station_set THEN
      v_first_station := v_product_rec.station;
      v_station_set := true;
    END IF;

    -- Recompute modifier deltas & enforce required / single / multiple rules
    v_opt_delta := 0;
    v_validated_opts := '[]'::jsonb;
    v_selected_ids := COALESCE(v_item->'option_ids', '[]'::jsonb);

    IF jsonb_typeof(v_selected_ids) <> 'array' THEN
      RAISE EXCEPTION 'Invalid option selection format';
    END IF;

    FOR v_group IN SELECT * FROM jsonb_array_elements(COALESCE(v_product_rec.modifier_groups, '[]'::jsonb)) LOOP
      v_group_match_count := 0;

      FOR v_opt IN SELECT * FROM jsonb_array_elements(COALESCE(v_group->'options', '[]'::jsonb)) LOOP
        v_opt_id := v_opt->>'id';
        IF v_selected_ids ? v_opt_id THEN
          v_group_match_count := v_group_match_count + 1;
          v_opt_delta := v_opt_delta + COALESCE((v_opt->>'delta')::NUMERIC(10, 2), 0);
          v_validated_opts := v_validated_opts || jsonb_build_object(
            'id', v_opt_id,
            'name', v_opt->>'name',
            'delta', COALESCE((v_opt->>'delta')::NUMERIC(10, 2), 0)
          );
        END IF;
      END LOOP;

      IF COALESCE((v_group->>'required')::BOOLEAN, false) AND v_group_match_count = 0 THEN
        RAISE EXCEPTION 'Missing required option for %', COALESCE(v_group->>'name', 'item');
      END IF;

      IF COALESCE(v_group->>'type', 'single') = 'single' AND v_group_match_count > 1 THEN
        RAISE EXCEPTION 'Only one option allowed for %', COALESCE(v_group->>'name', 'item');
      END IF;
    END LOOP;

    v_unit_price := GREATEST(0, v_product_rec.price + v_opt_delta);
    v_line_total := v_unit_price * v_qty;
    v_subtotal := v_subtotal + v_line_total;
    v_note := left(COALESCE(trim(v_item->>'note'), ''), 240);

    INSERT INTO public.foodcraft_order_items (
      restaurant_id, order_id, product_id, product_name,
      quantity, unit_price, line_total, selected_options, notes
    )
    VALUES (
      v_restaurant_id, v_order_id, v_product_rec.id, v_product_rec.name,
      v_qty, v_unit_price, v_line_total, v_validated_opts, v_note
    );
  END LOOP;

  -- 5. Validate coupon expiry & usage limit atomically (prevents concurrent overuse)
  IF p_coupon_code IS NOT NULL AND length(trim(p_coupon_code)) > 0 THEN
    SELECT c.id, c.code, c.discount_type, c.discount_value, c.min_total, c.expires_at, c.max_uses, c.used_count
      INTO v_coupon_rec
    FROM public.foodcraft_coupons c
    WHERE c.restaurant_id = v_restaurant_id
      AND upper(c.code) = upper(trim(p_coupon_code))
      AND c.is_active = true
    FOR UPDATE;

    IF v_coupon_rec.id IS NULL THEN
      RAISE EXCEPTION 'Coupon code is not valid or inactive';
    END IF;

    IF v_coupon_rec.expires_at IS NOT NULL AND v_coupon_rec.expires_at <= now() THEN
      RAISE EXCEPTION 'Coupon code has expired';
    END IF;

    IF v_subtotal < v_coupon_rec.min_total THEN
      RAISE EXCEPTION 'Order total does not meet coupon minimum';
    END IF;

    UPDATE public.foodcraft_coupons
       SET used_count = used_count + 1
     WHERE id = v_coupon_rec.id
       AND (max_uses IS NULL OR used_count < max_uses)
       AND (expires_at IS NULL OR expires_at > now());

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Coupon usage limit reached';
    END IF;

    v_coupon_applied := v_coupon_rec.code;
    IF v_coupon_rec.discount_type = 'percent' THEN
      v_discount := ROUND((v_subtotal * LEAST(v_coupon_rec.discount_value, 100)) / 100.0, 2);
    ELSE
      v_discount := LEAST(v_subtotal, v_coupon_rec.discount_value);
    END IF;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount);

  -- 6. Finalize totals using transaction-local internal flag, then reset immediately
  PERFORM pg_catalog.set_config('foodcraft.internal_order_calc', 'true', true);

  UPDATE public.foodcraft_orders
     SET station     = v_first_station,
         coupon_code = v_coupon_applied,
         subtotal    = v_subtotal,
         discount    = v_discount,
         total       = v_total
   WHERE id = v_order_id;

  PERFORM pg_catalog.set_config('foodcraft.internal_order_calc', 'false', true);

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'table_code', v_table_code,
    'status', 'New',
    'subtotal', v_subtotal,
    'discount', v_discount,
    'total', v_total,
    'coupon_code', v_coupon_applied
  );
END;
$$;

REVOKE ALL ON FUNCTION public.foodcraft_place_order(TEXT, JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.foodcraft_place_order(TEXT, JSONB, TEXT) TO anon, authenticated;

-- ============================================================================
-- 5.1 SECURE QR TOKEN ROTATION RPC (Replaces predictable demo tokens for live use)
--     Uses PostgreSQL CSPRNG UUIDv4 (122 bits entropy, zero external extensions).
-- ============================================================================
CREATE OR REPLACE FUNCTION public.foodcraft_rotate_qr_token(p_table_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_restaurant_id UUID;
  v_table_code    TEXT;
  v_new_token     TEXT;
BEGIN
  SELECT t.restaurant_id, t.code
    INTO v_restaurant_id, v_table_code
  FROM public.foodcraft_tables t
  WHERE t.id = p_table_id;

  IF v_restaurant_id IS NULL THEN
    RAISE EXCEPTION 'Table not found';
  END IF;

  IF NOT (foodcraft_private.is_manager_of(v_restaurant_id) OR foodcraft_private.is_super_admin()) THEN
    RAISE EXCEPTION 'Not authorized to rotate QR token';
  END IF;

  v_new_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  INSERT INTO public.foodcraft_qr_codes (restaurant_id, table_id, qr_token, target_path, is_active)
  VALUES (v_restaurant_id, p_table_id, v_new_token, '/qr?table=' || v_table_code, true)
  ON CONFLICT (table_id)
  DO UPDATE SET qr_token = EXCLUDED.qr_token, is_active = true;

  RETURN v_new_token;
END;
$$;

REVOKE ALL ON FUNCTION public.foodcraft_rotate_qr_token(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.foodcraft_rotate_qr_token(UUID) TO authenticated;

-- ============================================================================
-- 6. COLUMN-LEVEL PRIVILEGES (Protect foodcraft_profiles.is_super_admin)
-- ============================================================================
REVOKE UPDATE ON public.foodcraft_profiles FROM anon, authenticated;
GRANT UPDATE (full_name, phone) ON public.foodcraft_profiles TO authenticated;

-- ============================================================================
-- 7. ROW LEVEL SECURITY POLICIES (Idempotent DROP + CREATE, zero recursion)
-- ============================================================================
ALTER TABLE public.foodcraft_restaurants   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_staff         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_categories    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_products      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_tables        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_qr_codes      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_orders        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_order_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_payments      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_stock         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_coupons       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_subscriptions ENABLE ROW LEVEL SECURITY;

-- 7.1 Restaurants
DROP POLICY IF EXISTS "fc_public_read_restaurants" ON public.foodcraft_restaurants;
DROP POLICY IF EXISTS "fc_restaurants_update_owner" ON public.foodcraft_restaurants;
DROP POLICY IF EXISTS "fc_restaurants_super_admin" ON public.foodcraft_restaurants;

CREATE POLICY "fc_public_read_restaurants" ON public.foodcraft_restaurants
  FOR SELECT TO anon, authenticated
  USING (status IN ('active', 'demo'));

CREATE POLICY "fc_restaurants_update_owner" ON public.foodcraft_restaurants
  FOR UPDATE TO authenticated
  USING (foodcraft_private.is_owner_of(id))
  WITH CHECK (foodcraft_private.is_owner_of(id));

CREATE POLICY "fc_restaurants_super_admin" ON public.foodcraft_restaurants
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.2 Profiles
DROP POLICY IF EXISTS "fc_profiles_select_own" ON public.foodcraft_profiles;
DROP POLICY IF EXISTS "fc_profiles_insert_own" ON public.foodcraft_profiles;
DROP POLICY IF EXISTS "fc_profiles_update_own" ON public.foodcraft_profiles;
DROP POLICY IF EXISTS "fc_profiles_super_admin" ON public.foodcraft_profiles;

CREATE POLICY "fc_profiles_select_own" ON public.foodcraft_profiles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);

CREATE POLICY "fc_profiles_insert_own" ON public.foodcraft_profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id AND is_super_admin = false);

CREATE POLICY "fc_profiles_update_own" ON public.foodcraft_profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

CREATE POLICY "fc_profiles_super_admin" ON public.foodcraft_profiles
  FOR SELECT TO authenticated
  USING (foodcraft_private.is_super_admin());

-- 7.3 Staff (Uses private helper — ZERO recursion!)
DROP POLICY IF EXISTS "fc_staff_select_member" ON public.foodcraft_staff;
DROP POLICY IF EXISTS "fc_staff_manage_owner" ON public.foodcraft_staff;
DROP POLICY IF EXISTS "fc_staff_super_admin" ON public.foodcraft_staff;

CREATE POLICY "fc_staff_select_member" ON public.foodcraft_staff
  FOR SELECT TO authenticated
  USING (foodcraft_private.is_staff_of(restaurant_id) OR user_id = (SELECT auth.uid()));

CREATE POLICY "fc_staff_manage_owner" ON public.foodcraft_staff
  FOR ALL TO authenticated
  USING (foodcraft_private.is_owner_of(restaurant_id))
  WITH CHECK (foodcraft_private.is_owner_of(restaurant_id));

CREATE POLICY "fc_staff_super_admin" ON public.foodcraft_staff
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.4 Categories
DROP POLICY IF EXISTS "fc_public_read_categories" ON public.foodcraft_categories;
DROP POLICY IF EXISTS "fc_categories_manage_owner" ON public.foodcraft_categories;
DROP POLICY IF EXISTS "fc_categories_super_admin" ON public.foodcraft_categories;

CREATE POLICY "fc_public_read_categories" ON public.foodcraft_categories
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "fc_categories_manage_owner" ON public.foodcraft_categories
  FOR ALL TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id))
  WITH CHECK (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_categories_super_admin" ON public.foodcraft_categories
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.5 Products
DROP POLICY IF EXISTS "fc_public_read_products" ON public.foodcraft_products;
DROP POLICY IF EXISTS "fc_products_manage_owner" ON public.foodcraft_products;
DROP POLICY IF EXISTS "fc_products_super_admin" ON public.foodcraft_products;

CREATE POLICY "fc_public_read_products" ON public.foodcraft_products
  FOR SELECT TO anon, authenticated
  USING (is_available = true);

CREATE POLICY "fc_products_manage_owner" ON public.foodcraft_products
  FOR ALL TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id))
  WITH CHECK (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_products_super_admin" ON public.foodcraft_products
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.6 Tables
DROP POLICY IF EXISTS "fc_public_read_tables" ON public.foodcraft_tables;
DROP POLICY IF EXISTS "fc_tables_manage_owner" ON public.foodcraft_tables;
DROP POLICY IF EXISTS "fc_tables_super_admin" ON public.foodcraft_tables;

CREATE POLICY "fc_public_read_tables" ON public.foodcraft_tables
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "fc_tables_manage_owner" ON public.foodcraft_tables
  FOR ALL TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id))
  WITH CHECK (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_tables_super_admin" ON public.foodcraft_tables
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.7 QR Codes
DROP POLICY IF EXISTS "fc_public_read_qr_codes" ON public.foodcraft_qr_codes;
DROP POLICY IF EXISTS "fc_qr_codes_manage_owner" ON public.foodcraft_qr_codes;
DROP POLICY IF EXISTS "fc_qr_codes_super_admin" ON public.foodcraft_qr_codes;

CREATE POLICY "fc_public_read_qr_codes" ON public.foodcraft_qr_codes
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "fc_qr_codes_manage_owner" ON public.foodcraft_qr_codes
  FOR ALL TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id))
  WITH CHECK (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_qr_codes_super_admin" ON public.foodcraft_qr_codes
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.8 Orders (Insert strictly via public.foodcraft_place_order RPC; financial fields guarded by trigger)
DROP POLICY IF EXISTS "fc_orders_select_staff" ON public.foodcraft_orders;
DROP POLICY IF EXISTS "fc_orders_update_staff" ON public.foodcraft_orders;
DROP POLICY IF EXISTS "fc_orders_super_admin" ON public.foodcraft_orders;

CREATE POLICY "fc_orders_select_staff" ON public.foodcraft_orders
  FOR SELECT TO authenticated
  USING (foodcraft_private.is_staff_of(restaurant_id));

CREATE POLICY "fc_orders_update_staff" ON public.foodcraft_orders
  FOR UPDATE TO authenticated
  USING (foodcraft_private.can_update_order_status(restaurant_id))
  WITH CHECK (foodcraft_private.can_update_order_status(restaurant_id));

CREATE POLICY "fc_orders_super_admin" ON public.foodcraft_orders
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.9 Order Items (Insert strictly via public.foodcraft_place_order RPC)
DROP POLICY IF EXISTS "fc_order_items_select_staff" ON public.foodcraft_order_items;
DROP POLICY IF EXISTS "fc_order_items_super_admin" ON public.foodcraft_order_items;

CREATE POLICY "fc_order_items_select_staff" ON public.foodcraft_order_items
  FOR SELECT TO authenticated
  USING (foodcraft_private.is_staff_of(restaurant_id));

CREATE POLICY "fc_order_items_super_admin" ON public.foodcraft_order_items
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.10 Payments
DROP POLICY IF EXISTS "fc_payments_select_owner" ON public.foodcraft_payments;
DROP POLICY IF EXISTS "fc_payments_super_admin" ON public.foodcraft_payments;

CREATE POLICY "fc_payments_select_owner" ON public.foodcraft_payments
  FOR SELECT TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_payments_super_admin" ON public.foodcraft_payments
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.11 Stock
DROP POLICY IF EXISTS "fc_stock_manage_staff" ON public.foodcraft_stock;
DROP POLICY IF EXISTS "fc_stock_super_admin" ON public.foodcraft_stock;

CREATE POLICY "fc_stock_manage_staff" ON public.foodcraft_stock
  FOR ALL TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id))
  WITH CHECK (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_stock_super_admin" ON public.foodcraft_stock
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.12 Coupons
DROP POLICY IF EXISTS "fc_public_read_coupons" ON public.foodcraft_coupons;
DROP POLICY IF EXISTS "fc_coupons_manage_owner" ON public.foodcraft_coupons;
DROP POLICY IF EXISTS "fc_coupons_super_admin" ON public.foodcraft_coupons;

CREATE POLICY "fc_public_read_coupons" ON public.foodcraft_coupons
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "fc_coupons_manage_owner" ON public.foodcraft_coupons
  FOR ALL TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id))
  WITH CHECK (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_coupons_super_admin" ON public.foodcraft_coupons
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.13 Notifications
DROP POLICY IF EXISTS "fc_notifications_manage_owner" ON public.foodcraft_notifications;
DROP POLICY IF EXISTS "fc_notifications_super_admin" ON public.foodcraft_notifications;

CREATE POLICY "fc_notifications_manage_owner" ON public.foodcraft_notifications
  FOR ALL TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id))
  WITH CHECK (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_notifications_super_admin" ON public.foodcraft_notifications
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7.14 Subscriptions
DROP POLICY IF EXISTS "fc_subscriptions_select_owner" ON public.foodcraft_subscriptions;
DROP POLICY IF EXISTS "fc_subscriptions_super_admin" ON public.foodcraft_subscriptions;

CREATE POLICY "fc_subscriptions_select_owner" ON public.foodcraft_subscriptions
  FOR SELECT TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_subscriptions_super_admin" ON public.foodcraft_subscriptions
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- ============================================================================
-- 8. IDEMPOTENT REALTIME PUBLICATION SETUP (Kitchen Display System)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'foodcraft_orders'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.foodcraft_orders;
  END IF;
END;
$$;
