-- ============================================================================
-- FOODCRAFT — Customer CRM v3 Migration (Approved)
-- Target project: gxeyxynpeckiacluhchl ONLY
-- Safety:
--   - Zero PII (phone/email) on foodcraft_orders (Kitchen/Realtime safe).
--   - Immutable invoice snapshot table excluded from supabase_realtime.
--   - Atomic idempotency BEFORE coupon increment.
--   - Existing 3-parameter public.foodcraft_place_order() preserved untouched.
--   - Zero changes to unrelated public tables or PRIYATAMEDITS.
-- ============================================================================

-- 1. Restaurant-scoped Customer Records (Owner/Manager & Super Admin ONLY)
CREATE TABLE IF NOT EXISTS public.foodcraft_customers (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id         UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  full_name             TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  phone                 TEXT NOT NULL CHECK (phone ~ '^[6-9][0-9]{9}$'),
  email                 TEXT NOT NULL CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' AND char_length(email) <= 160),
  marketing_consent     BOOLEAN NOT NULL DEFAULT false,
  consent_purpose       TEXT NOT NULL DEFAULT 'promotional_offers',
  consent_updated_at    TIMESTAMPTZ,
  consent_withdrawn_at  TIMESTAMPTZ,
  first_order_at        TIMESTAMPTZ,
  last_order_at         TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, phone),
  UNIQUE (restaurant_id, id)
);

CREATE INDEX IF NOT EXISTS idx_fc_customers_rest_email ON public.foodcraft_customers (restaurant_id, lower(email));
CREATE INDEX IF NOT EXISTS idx_fc_customers_rest_last  ON public.foodcraft_customers (restaurant_id, last_order_at DESC);

-- 2. Immutable Invoice Snapshot Table (NOT in supabase_realtime; Owner/Manager ONLY)
CREATE TABLE IF NOT EXISTS public.foodcraft_order_invoices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   UUID NOT NULL REFERENCES public.foodcraft_restaurants(id) ON DELETE CASCADE,
  order_id        UUID NOT NULL,
  customer_name   TEXT NOT NULL,
  customer_phone  TEXT NOT NULL,
  customer_email  TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (order_id),
  CONSTRAINT fk_fc_invoices_order_tenant
    FOREIGN KEY (restaurant_id, order_id)
    REFERENCES public.foodcraft_orders(restaurant_id, id)
    ON DELETE CASCADE
);

-- 3. Extend foodcraft_orders with NON-PII fields ONLY (Realtime-safe)
ALTER TABLE public.foodcraft_orders
  ADD COLUMN IF NOT EXISTS customer_id     UUID,
  ADD COLUMN IF NOT EXISTS customer_name   TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_fc_orders_idempotency
  ON public.foodcraft_orders (restaurant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_fc_orders_customer_tenant') THEN
    ALTER TABLE public.foodcraft_orders
      ADD CONSTRAINT fk_fc_orders_customer_tenant
      FOREIGN KEY (restaurant_id, customer_id)
      REFERENCES public.foodcraft_customers(restaurant_id, id)
      ON DELETE SET NULL (customer_id);
  END IF;
END;
$$;

-- 4. Extend foodcraft_notifications for atomic email claiming & deduplication
ALTER TABLE public.foodcraft_notifications
  ADD COLUMN IF NOT EXISTS order_id   UUID,
  ADD COLUMN IF NOT EXISTS attempts   INT NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sent_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_error TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_fc_notif_order_dedup
  ON public.foodcraft_notifications (restaurant_id, order_id, event_key)
  WHERE order_id IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_fc_notif_order_tenant') THEN
    ALTER TABLE public.foodcraft_notifications
      ADD CONSTRAINT fk_fc_notif_order_tenant
      FOREIGN KEY (restaurant_id, order_id)
      REFERENCES public.foodcraft_orders(restaurant_id, id)
      ON DELETE CASCADE;
  END IF;
END;
$$;

ALTER TABLE public.foodcraft_notifications
  DROP CONSTRAINT IF EXISTS foodcraft_notifications_status_check;
ALTER TABLE public.foodcraft_notifications
  ADD CONSTRAINT foodcraft_notifications_status_check
  CHECK (status IN ('not_connected', 'queued', 'processing', 'sent', 'failed'));

-- 5. Column-level UPDATE grants (defense in depth)
REVOKE UPDATE ON public.foodcraft_orders    FROM anon, authenticated;
GRANT  UPDATE (status, priority) ON public.foodcraft_orders TO authenticated;

REVOKE UPDATE ON public.foodcraft_customers FROM anon, authenticated;
GRANT  UPDATE (full_name, email, marketing_consent, consent_updated_at, consent_withdrawn_at, updated_at)
  ON public.foodcraft_customers TO authenticated;

-- 6. Strict RLS on new tables (ZERO anon access; ZERO kitchen/cashier PII access)
ALTER TABLE public.foodcraft_customers      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foodcraft_order_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fc_customers_select_manager" ON public.foodcraft_customers;
DROP POLICY IF EXISTS "fc_customers_update_manager" ON public.foodcraft_customers;
DROP POLICY IF EXISTS "fc_customers_super_admin"    ON public.foodcraft_customers;

CREATE POLICY "fc_customers_select_manager" ON public.foodcraft_customers
  FOR SELECT TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_customers_update_manager" ON public.foodcraft_customers
  FOR UPDATE TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id))
  WITH CHECK (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_customers_super_admin" ON public.foodcraft_customers
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

DROP POLICY IF EXISTS "fc_invoices_select_manager" ON public.foodcraft_order_invoices;
DROP POLICY IF EXISTS "fc_invoices_super_admin"    ON public.foodcraft_order_invoices;

CREATE POLICY "fc_invoices_select_manager" ON public.foodcraft_order_invoices
  FOR SELECT TO authenticated
  USING (foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_invoices_super_admin" ON public.foodcraft_order_invoices
  FOR ALL TO authenticated
  USING (foodcraft_private.is_super_admin())
  WITH CHECK (foodcraft_private.is_super_admin());

-- 7. Extend guard_order_financials() preserving ALL existing checks (SECURITY INVOKER)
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
    IF NEW.restaurant_id     IS DISTINCT FROM OLD.restaurant_id
       OR NEW.table_id       IS DISTINCT FROM OLD.table_id
       OR NEW.table_code     IS DISTINCT FROM OLD.table_code
       OR NEW.order_number   IS DISTINCT FROM OLD.order_number
       OR NEW.subtotal       IS DISTINCT FROM OLD.subtotal
       OR NEW.discount       IS DISTINCT FROM OLD.discount
       OR NEW.total          IS DISTINCT FROM OLD.total
       OR NEW.coupon_code    IS DISTINCT FROM OLD.coupon_code
       OR NEW.is_demo        IS DISTINCT FROM OLD.is_demo
       OR NEW.customer_id    IS DISTINCT FROM OLD.customer_id
       OR NEW.customer_name  IS DISTINCT FROM OLD.customer_name
       OR NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key THEN
      RAISE EXCEPTION 'Only order status and priority may be updated by staff';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 8. New public.foodcraft_place_order_v2() with atomic idempotency + customer CRM
--    (Existing 3-parameter public.foodcraft_place_order() remains untouched!)
CREATE OR REPLACE FUNCTION public.foodcraft_place_order_v2(
  p_qr_token        TEXT,
  p_items           JSONB,
  p_coupon_code     TEXT DEFAULT NULL,
  p_customer        JSONB DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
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
  v_existing          RECORD;
  v_cust_name         TEXT;
  v_cust_phone_raw    TEXT;
  v_cust_phone        TEXT;
  v_cust_email        TEXT;
  v_cust_consent      BOOLEAN := false;
  v_customer_id       UUID;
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
  v_idem_key          TEXT := NULL;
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

  -- 2. Validate idempotency key format if provided
  IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
    v_idem_key := trim(p_idempotency_key);
    IF char_length(v_idem_key) < 16 OR char_length(v_idem_key) > 128 THEN
      RAISE EXCEPTION 'Invalid idempotency key';
    END IF;
  END IF;

  -- 3. Validate mandatory customer details server-side
  IF p_customer IS NULL OR jsonb_typeof(p_customer) <> 'object' THEN
    RAISE EXCEPTION 'Customer details are required';
  END IF;

  v_cust_name := trim(COALESCE(p_customer->>'full_name', ''));
  v_cust_phone_raw := regexp_replace(COALESCE(p_customer->>'phone', ''), '\D', '', 'g');
  IF length(v_cust_phone_raw) = 12 AND left(v_cust_phone_raw, 2) = '91' THEN
    v_cust_phone := substr(v_cust_phone_raw, 3);
  ELSIF length(v_cust_phone_raw) = 11 AND left(v_cust_phone_raw, 1) = '0' THEN
    v_cust_phone := substr(v_cust_phone_raw, 2);
  ELSE
    v_cust_phone := v_cust_phone_raw;
  END IF;
  v_cust_email := lower(trim(COALESCE(p_customer->>'email', '')));
  v_cust_consent := COALESCE((p_customer->>'marketing_consent')::BOOLEAN, false);

  IF char_length(v_cust_name) < 2 OR char_length(v_cust_name) > 100 THEN
    RAISE EXCEPTION 'Please enter a valid full name';
  END IF;

  IF v_cust_phone !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Please enter a valid 10-digit Indian mobile number';
  END IF;

  IF v_cust_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' OR char_length(v_cust_email) > 160 THEN
    RAISE EXCEPTION 'Please enter a valid email address';
  END IF;

  -- 4. Validate items array before inserting anything
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;
  IF jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Too many items in a single order';
  END IF;

  -- 5. ATOMIC IDEMPOTENCY SLOT: claim order row BEFORE touching coupons!
  v_order_number := 'NS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  IF v_idem_key IS NOT NULL THEN
    INSERT INTO public.foodcraft_orders (
      restaurant_id, table_id, order_number, table_code,
      status, station, priority, subtotal, discount, total,
      is_demo, customer_name, idempotency_key
    )
    VALUES (
      v_restaurant_id, v_table_id, v_order_number, v_table_code,
      'New', v_first_station, 'normal', 0, 0, 0,
      v_is_demo, v_cust_name, v_idem_key
    )
    ON CONFLICT (restaurant_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL
    DO NOTHING
    RETURNING id INTO v_order_id;

    -- Duplicate key hit: return existing order ONLY if table matches (never touch coupons!)
    IF v_order_id IS NULL THEN
      SELECT id, order_number, table_id, table_code, status, subtotal, discount, total, coupon_code
        INTO v_existing
      FROM public.foodcraft_orders
      WHERE restaurant_id = v_restaurant_id
        AND idempotency_key = v_idem_key;

      IF v_existing.table_id IS DISTINCT FROM v_table_id THEN
        RAISE EXCEPTION 'Idempotency key mismatch for table';
      END IF;

      RETURN jsonb_build_object(
        'order_id', v_existing.id,
        'order_number', v_existing.order_number,
        'table_code', v_existing.table_code,
        'status', v_existing.status,
        'subtotal', v_existing.subtotal,
        'discount', v_existing.discount,
        'total', v_existing.total,
        'coupon_code', v_existing.coupon_code,
        'duplicate', true
      );
    END IF;
  ELSE
    INSERT INTO public.foodcraft_orders (
      restaurant_id, table_id, order_number, table_code,
      status, station, priority, subtotal, discount, total,
      is_demo, customer_name
    )
    VALUES (
      v_restaurant_id, v_table_id, v_order_number, v_table_code,
      'New', v_first_station, 'normal', 0, 0, 0,
      v_is_demo, v_cust_name
    )
    RETURNING id INTO v_order_id;
  END IF;

  -- 6. Upsert restaurant-scoped customer (strict consent tracking)
  INSERT INTO public.foodcraft_customers (
    restaurant_id, full_name, phone, email,
    marketing_consent, consent_updated_at, consent_withdrawn_at,
    first_order_at, last_order_at
  )
  VALUES (
    v_restaurant_id, v_cust_name, v_cust_phone, v_cust_email,
    v_cust_consent,
    CASE WHEN v_cust_consent THEN now() ELSE NULL END,
    NULL,
    now(), now()
  )
  ON CONFLICT (restaurant_id, phone)
  DO UPDATE SET
    full_name            = EXCLUDED.full_name,
    email                = EXCLUDED.email,
    consent_withdrawn_at = CASE
      WHEN public.foodcraft_customers.marketing_consent = true AND EXCLUDED.marketing_consent = false
      THEN now()
      ELSE public.foodcraft_customers.consent_withdrawn_at
    END,
    consent_updated_at   = CASE
      WHEN public.foodcraft_customers.marketing_consent IS DISTINCT FROM EXCLUDED.marketing_consent
      THEN now()
      ELSE public.foodcraft_customers.consent_updated_at
    END,
    marketing_consent    = EXCLUDED.marketing_consent,
    last_order_at        = now(),
    updated_at           = now()
  RETURNING id INTO v_customer_id;

  -- 7. Validate each item, modifier rules, and compute authoritative prices from DB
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

  -- 8. Validate coupon expiry & usage limit atomically (FOR UPDATE)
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

  -- 9. Finalize order header (internal flag set & reset immediately)
  PERFORM pg_catalog.set_config('foodcraft.internal_order_calc', 'true', true);

  UPDATE public.foodcraft_orders
     SET station     = v_first_station,
         coupon_code = v_coupon_applied,
         subtotal    = v_subtotal,
         discount    = v_discount,
         total       = v_total,
         customer_id = v_customer_id
   WHERE id = v_order_id;

  PERFORM pg_catalog.set_config('foodcraft.internal_order_calc', 'false', true);

  -- 10. Save immutable invoice snapshot (Owner/Manager only, NOT in Realtime)
  INSERT INTO public.foodcraft_order_invoices (
    restaurant_id, order_id, customer_name, customer_phone, customer_email
  )
  VALUES (
    v_restaurant_id, v_order_id, v_cust_name, v_cust_phone, v_cust_email
  );

  -- 11. Deduplicated email notification record (not_connected until Edge Function secrets added)
  INSERT INTO public.foodcraft_notifications (
    restaurant_id, order_id, channel, event_key, template_body, recipient, status
  )
  VALUES (
    v_restaurant_id, v_order_id, 'email', 'bill.email',
    'Digital invoice for order ' || v_order_number, v_cust_email, 'not_connected'
  )
  ON CONFLICT (restaurant_id, order_id, event_key) WHERE order_id IS NOT NULL
  DO NOTHING;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'table_code', v_table_code,
    'status', 'New',
    'subtotal', v_subtotal,
    'discount', v_discount,
    'total', v_total,
    'coupon_code', v_coupon_applied,
    'duplicate', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.foodcraft_place_order_v2(TEXT, JSONB, TEXT, JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.foodcraft_place_order_v2(TEXT, JSONB, TEXT, JSONB, TEXT) TO anon, authenticated;
```
