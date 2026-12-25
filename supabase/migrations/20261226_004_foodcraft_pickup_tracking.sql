-- ============================================================================
-- FOODCRAFT — Phase 2: Counter Pickup, Status Workflow & Secure Tracking (v3)
-- Target project: gxeyxynpeckiacluhchl ONLY
-- Status: LOCAL FILE FOR REVIEW ONLY — NOT YET EXECUTED
-- Safety:
--   - NO home delivery support (strictly 'dine_in' | 'counter_pickup').
--   - Strict DB CHECK enforcing pickup_token format on counter_pickup and
--     NULL pickup_token on dine_in.
--   - 40-bit unambiguous order_number (NS-XXXX-XXXX) and pickup_token
--     (PK-XXXX-XXXX) with separate unique indexes & collision retry loops.
--   - Raw tracking tokens are NEVER stored; only SHA-256 hashes live in
--     non-Realtime public.foodcraft_order_tracking_tokens.
--   - Advisory lock + unique index + phone-bound duplicate token recovery.
--   - Explicit REVOKE UPDATE ... FROM PUBLIC, anon, authenticated before
--     column-level GRANT UPDATE (status, priority) TO authenticated.
--   - Existing 3-arg foodcraft_place_order() preserved untouched.
--   - Zero changes to unrelated public tables or PRIYATAMEDITS.
-- ============================================================================

-- 1. Extend foodcraft_orders with order_type, pickup_token, and server timestamps
ALTER TABLE public.foodcraft_orders
  ADD COLUMN IF NOT EXISTS order_type    TEXT NOT NULL DEFAULT 'dine_in',
  ADD COLUMN IF NOT EXISTS pickup_token  TEXT,
  ADD COLUMN IF NOT EXISTS accepted_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS preparing_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ready_at      TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS served_at     TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS collected_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_at  TIMESTAMPTZ;

ALTER TABLE public.foodcraft_orders
  DROP CONSTRAINT IF EXISTS foodcraft_orders_order_type_check;
ALTER TABLE public.foodcraft_orders
  ADD CONSTRAINT foodcraft_orders_order_type_check
  CHECK (order_type IN ('dine_in', 'counter_pickup'));

ALTER TABLE public.foodcraft_orders
  DROP CONSTRAINT IF EXISTS foodcraft_orders_type_table_check;
ALTER TABLE public.foodcraft_orders
  ADD CONSTRAINT foodcraft_orders_type_table_check
  CHECK (
    (order_type = 'counter_pickup' AND table_id IS NULL AND table_code = 'Counter Pickup')
    OR order_type = 'dine_in'
  );

-- Strict pickup_token contract: required & exact format for counter_pickup; NULL for dine_in
ALTER TABLE public.foodcraft_orders
  DROP CONSTRAINT IF EXISTS foodcraft_orders_pickup_token_check;
ALTER TABLE public.foodcraft_orders
  ADD CONSTRAINT foodcraft_orders_pickup_token_check
  CHECK (
    (
      order_type = 'counter_pickup'
      AND pickup_token IS NOT NULL
      AND pickup_token ~ '^PK-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$'
    )
    OR
    (order_type = 'dine_in' AND pickup_token IS NULL)
  );

-- Expand status constraint while preserving 'Completed' for backward compatibility
ALTER TABLE public.foodcraft_orders
  DROP CONSTRAINT IF EXISTS foodcraft_orders_status_check;
ALTER TABLE public.foodcraft_orders
  ADD CONSTRAINT foodcraft_orders_status_check
  CHECK (status IN ('New', 'Accepted', 'Preparing', 'Ready', 'Served', 'Collected', 'Completed', 'Cancelled'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_fc_orders_pickup_token
  ON public.foodcraft_orders (restaurant_id, pickup_token)
  WHERE pickup_token IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_fc_orders_order_number
  ON public.foodcraft_orders (restaurant_id, order_number);

-- 2. Non-Realtime table for SHA-256 tracking token hashes (ZERO anon/staff SELECT)
CREATE TABLE IF NOT EXISTS public.foodcraft_order_tracking_tokens (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id  UUID NOT NULL,
  order_id       UUID NOT NULL,
  token_hash     TEXT NOT NULL UNIQUE,
  expires_at     TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  rotated_at     TIMESTAMPTZ,
  UNIQUE (order_id),
  CONSTRAINT fk_fc_tracking_order_tenant
    FOREIGN KEY (restaurant_id, order_id)
    REFERENCES public.foodcraft_orders(restaurant_id, id)
    ON DELETE CASCADE
);

ALTER TABLE public.foodcraft_order_tracking_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.foodcraft_order_tracking_tokens FROM PUBLIC, anon, authenticated;

-- 3. Private helpers (zero public access)
CREATE OR REPLACE FUNCTION foodcraft_private.generate_pickup_token()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_alphabet TEXT := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; -- 32 chars exact, no 0/O/1/I
  v_bytes    BYTEA := extensions.gen_random_bytes(8);
  v_out      TEXT := '';
  v_i        INT;
BEGIN
  FOR v_i IN 0..7 LOOP
    v_out := v_out || substr(v_alphabet, (get_byte(v_bytes, v_i) & 31) + 1, 1);
  END LOOP;
  RETURN 'PK-' || substr(v_out, 1, 4) || '-' || substr(v_out, 5, 4);
END;
$$;

REVOKE ALL ON FUNCTION foodcraft_private.generate_pickup_token() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION foodcraft_private.generate_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_alphabet TEXT := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; -- 32 chars exact, no 0/O/1/I
  v_bytes    BYTEA := extensions.gen_random_bytes(8);
  v_out      TEXT := '';
  v_i        INT;
BEGIN
  FOR v_i IN 0..7 LOOP
    v_out := v_out || substr(v_alphabet, (get_byte(v_bytes, v_i) & 31) + 1, 1);
  END LOOP;
  RETURN 'NS-' || substr(v_out, 1, 4) || '-' || substr(v_out, 5, 4);
END;
$$;

REVOKE ALL ON FUNCTION foodcraft_private.generate_order_number() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION foodcraft_private.issue_tracking_token(
  p_restaurant_id UUID,
  p_order_id      UUID
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token TEXT;
  v_hash  TEXT;
BEGIN
  v_token := encode(extensions.gen_random_bytes(32), 'hex'); -- 256-bit entropy
  v_hash  := encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex');

  INSERT INTO public.foodcraft_order_tracking_tokens (restaurant_id, order_id, token_hash, expires_at)
  VALUES (p_restaurant_id, p_order_id, v_hash, now() + interval '7 days')
  ON CONFLICT (order_id) DO UPDATE
    SET token_hash = EXCLUDED.token_hash,
        expires_at = EXCLUDED.expires_at,
        rotated_at = now();

  RETURN v_token;
END;
$$;

REVOKE ALL ON FUNCTION foodcraft_private.issue_tracking_token(UUID, UUID) FROM PUBLIC, anon, authenticated;

-- 4. Explicit UPDATE privilege lockdown (revokes PUBLIC inheritance too)
--    Compatible with updateOrderStatusDb(): .update({ status }).eq('id', orderDbId)
REVOKE UPDATE ON public.foodcraft_orders FROM PUBLIC, anon, authenticated;
GRANT  UPDATE (status, priority) ON public.foodcraft_orders TO authenticated;

-- 5. Update guard_order_financials(): immutable fields + valid status transitions + server timestamps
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
    IF NEW.restaurant_id       IS DISTINCT FROM OLD.restaurant_id
       OR NEW.table_id         IS DISTINCT FROM OLD.table_id
       OR NEW.table_code       IS DISTINCT FROM OLD.table_code
       OR NEW.order_number     IS DISTINCT FROM OLD.order_number
       OR NEW.order_type       IS DISTINCT FROM OLD.order_type
       OR NEW.pickup_token     IS DISTINCT FROM OLD.pickup_token
       OR NEW.subtotal         IS DISTINCT FROM OLD.subtotal
       OR NEW.discount         IS DISTINCT FROM OLD.discount
       OR NEW.total            IS DISTINCT FROM OLD.total
       OR NEW.coupon_code      IS DISTINCT FROM OLD.coupon_code
       OR NEW.is_demo          IS DISTINCT FROM OLD.is_demo
       OR NEW.customer_id      IS DISTINCT FROM OLD.customer_id
       OR NEW.customer_name    IS DISTINCT FROM OLD.customer_name
       OR NEW.idempotency_key  IS DISTINCT FROM OLD.idempotency_key
       OR NEW.accepted_at      IS DISTINCT FROM OLD.accepted_at
       OR NEW.preparing_at     IS DISTINCT FROM OLD.preparing_at
       OR NEW.ready_at         IS DISTINCT FROM OLD.ready_at
       OR NEW.served_at        IS DISTINCT FROM OLD.served_at
       OR NEW.collected_at     IS DISTINCT FROM OLD.collected_at
       OR NEW.cancelled_at     IS DISTINCT FROM OLD.cancelled_at THEN
      RAISE EXCEPTION 'Only order status and priority may be updated by staff';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF OLD.status IN ('Served', 'Collected', 'Completed', 'Cancelled') THEN
        RAISE EXCEPTION 'Cannot change status of a finalized order (%)', OLD.status;
      END IF;

      IF OLD.order_type = 'dine_in' THEN
        IF NOT (
          (OLD.status = 'New'       AND NEW.status IN ('Accepted', 'Preparing', 'Cancelled')) OR
          (OLD.status = 'Accepted'  AND NEW.status IN ('Preparing', 'Cancelled')) OR
          (OLD.status = 'Preparing' AND NEW.status IN ('Ready', 'Cancelled')) OR
          (OLD.status = 'Ready'     AND NEW.status IN ('Served', 'Completed', 'Cancelled'))
        ) THEN
          RAISE EXCEPTION 'Invalid dine-in transition: % -> %', OLD.status, NEW.status;
        END IF;
      ELSIF OLD.order_type = 'counter_pickup' THEN
        IF NOT (
          (OLD.status = 'New'       AND NEW.status IN ('Accepted', 'Preparing', 'Cancelled')) OR
          (OLD.status = 'Accepted'  AND NEW.status IN ('Preparing', 'Cancelled')) OR
          (OLD.status = 'Preparing' AND NEW.status IN ('Ready', 'Cancelled')) OR
          (OLD.status = 'Ready'     AND NEW.status IN ('Collected', 'Completed', 'Cancelled'))
        ) THEN
          RAISE EXCEPTION 'Invalid counter pickup transition: % -> %', OLD.status, NEW.status;
        END IF;
      END IF;
    END IF;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'Accepted'  THEN NEW.accepted_at  := COALESCE(OLD.accepted_at,  now()); END IF;
    IF NEW.status = 'Preparing' THEN NEW.preparing_at := COALESCE(OLD.preparing_at, now()); END IF;
    IF NEW.status = 'Ready'     THEN NEW.ready_at     := COALESCE(OLD.ready_at,     now()); END IF;
    IF NEW.status = 'Served'    THEN NEW.served_at    := COALESCE(OLD.served_at,    now()); END IF;
    IF NEW.status = 'Collected' THEN NEW.collected_at := COALESCE(OLD.collected_at, now()); END IF;
    IF NEW.status = 'Cancelled' THEN NEW.cancelled_at := COALESCE(OLD.cancelled_at, now()); END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 6. Updated 5-param public.foodcraft_place_order_v2()
--    - order_type = 'dine_in', pickup_token = NULL (satisfies strict CHECK)
--    - order_number retry loop on idx_fc_orders_order_number BEFORE items/coupons/invoices
--    - advisory lock + phone-bound duplicate tracking token recovery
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
  v_order_num_tries   INT := 0;
  v_constraint        TEXT;
  v_existing          RECORD;
  v_invoice_phone     TEXT;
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
  v_tracking_token    TEXT;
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

  -- 2. Validate idempotency key & serialize concurrent duplicates
  IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
    v_idem_key := trim(p_idempotency_key);
    IF char_length(v_idem_key) < 16 OR char_length(v_idem_key) > 128 THEN
      RAISE EXCEPTION 'Invalid idempotency key';
    END IF;
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(v_restaurant_id::text || ':' || v_idem_key, 0)
    );
  END IF;

  -- 3. Validate mandatory customer details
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

  -- 4. Validate items array
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;
  IF jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Too many items in a single order';
  END IF;

  -- 5. Atomic idempotency claim + order_number collision retry BEFORE items/coupons/invoices
  LOOP
    v_order_num_tries := v_order_num_tries + 1;
    v_order_number := foodcraft_private.generate_order_number();

    BEGIN
      IF v_idem_key IS NOT NULL THEN
        INSERT INTO public.foodcraft_orders (
          restaurant_id, table_id, order_number, table_code, order_type, pickup_token,
          status, station, priority, subtotal, discount, total,
          is_demo, customer_name, idempotency_key
        )
        VALUES (
          v_restaurant_id, v_table_id, v_order_number, v_table_code, 'dine_in', NULL,
          'New', v_first_station, 'normal', 0, 0, 0,
          v_is_demo, v_cust_name, v_idem_key
        )
        ON CONFLICT (restaurant_id, idempotency_key)
        WHERE idempotency_key IS NOT NULL
        DO NOTHING
        RETURNING id INTO v_order_id;
      ELSE
        INSERT INTO public.foodcraft_orders (
          restaurant_id, table_id, order_number, table_code, order_type, pickup_token,
          status, station, priority, subtotal, discount, total,
          is_demo, customer_name
        )
        VALUES (
          v_restaurant_id, v_table_id, v_order_number, v_table_code, 'dine_in', NULL,
          'New', v_first_station, 'normal', 0, 0, 0,
          v_is_demo, v_cust_name
        )
        RETURNING id INTO v_order_id;
      END IF;
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;
      IF v_constraint = 'idx_fc_orders_order_number' AND v_order_num_tries < 5 THEN
        CONTINUE;
      END IF;
      RAISE;
    END;
  END LOOP;

  -- Duplicate idempotency hit: verify order_type, table_id & phone, then rotate tracking token
  IF v_order_id IS NULL THEN
    SELECT id, order_number, order_type, table_id, table_code, status, subtotal, discount, total, coupon_code
      INTO v_existing
    FROM public.foodcraft_orders
    WHERE restaurant_id = v_restaurant_id
      AND idempotency_key = v_idem_key;

    IF v_existing.order_type <> 'dine_in' OR v_existing.table_id IS DISTINCT FROM v_table_id THEN
      RAISE EXCEPTION 'Idempotency key mismatch for table';
    END IF;

    SELECT customer_phone INTO v_invoice_phone
    FROM public.foodcraft_order_invoices
    WHERE restaurant_id = v_restaurant_id AND order_id = v_existing.id;

    IF v_invoice_phone IS DISTINCT FROM v_cust_phone THEN
      RAISE EXCEPTION 'Idempotency key mismatch';
    END IF;

    v_tracking_token := foodcraft_private.issue_tracking_token(v_restaurant_id, v_existing.id);

    RETURN jsonb_build_object(
      'order_id', v_existing.id,
      'order_number', v_existing.order_number,
      'order_type', 'dine_in',
      'table_code', v_existing.table_code,
      'tracking_token', v_tracking_token,
      'status', v_existing.status,
      'subtotal', v_existing.subtotal,
      'discount', v_existing.discount,
      'total', v_existing.total,
      'coupon_code', v_existing.coupon_code,
      'duplicate', true
    );
  END IF;

  -- 6. Upsert customer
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

  -- 7. Validate items & compute authoritative DB prices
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

  -- 8. Validate coupon atomically (FOR UPDATE)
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

  -- 9. Finalize order header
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

  -- 10. Issue 256-bit tracking token (stores SHA-256 hash only)
  v_tracking_token := foodcraft_private.issue_tracking_token(v_restaurant_id, v_order_id);

  -- 11. Immutable invoice snapshot
  INSERT INTO public.foodcraft_order_invoices (
    restaurant_id, order_id, customer_name, customer_phone, customer_email
  )
  VALUES (
    v_restaurant_id, v_order_id, v_cust_name, v_cust_phone, v_cust_email
  );

  -- 12. Deduplicated email notification row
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
    'order_type', 'dine_in',
    'table_code', v_table_code,
    'tracking_token', v_tracking_token,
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

-- 7. NEW RPC: public.foodcraft_place_pickup_order()
--    - Separate retry counters & handlers for idx_fc_orders_pickup_token vs idx_fc_orders_order_number
--    - Both retries occur BEFORE customer, items, coupon increment, tracking token, invoice, or notification
CREATE OR REPLACE FUNCTION public.foodcraft_place_pickup_order(
  p_restaurant_slug TEXT,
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
  v_is_demo           BOOLEAN;
  v_order_id          UUID;
  v_order_number      TEXT;
  v_pickup_token      TEXT;
  v_pickup_tries      INT := 0;
  v_order_num_tries   INT := 0;
  v_constraint        TEXT;
  v_existing          RECORD;
  v_invoice_phone     TEXT;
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
  v_first_station     TEXT := 'Sweets Counter';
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
  v_tracking_token    TEXT;
BEGIN
  -- 1. Resolve restaurant strictly by active/demo slug
  SELECT r.id, r.is_demo
    INTO v_restaurant_id, v_is_demo
  FROM public.foodcraft_restaurants r
  WHERE r.slug = trim(COALESCE(p_restaurant_slug, ''))
    AND r.status IN ('active', 'demo');

  IF v_restaurant_id IS NULL THEN
    RAISE EXCEPTION 'Restaurant not found or inactive';
  END IF;

  -- 2. Validate idempotency key & serialize concurrent duplicates
  IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
    v_idem_key := trim(p_idempotency_key);
    IF char_length(v_idem_key) < 16 OR char_length(v_idem_key) > 128 THEN
      RAISE EXCEPTION 'Invalid idempotency key';
    END IF;
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(v_restaurant_id::text || ':' || v_idem_key, 0)
    );
  END IF;

  -- 3. Validate mandatory customer details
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

  -- 4. Validate items array
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;
  IF jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Too many items in a single order';
  END IF;

  -- 5. Atomic idempotency check + distinct pickup_token / order_number collision retries
  v_pickup_token := foodcraft_private.generate_pickup_token();
  v_order_number := foodcraft_private.generate_order_number();

  LOOP
    BEGIN
      IF v_idem_key IS NOT NULL THEN
        INSERT INTO public.foodcraft_orders (
          restaurant_id, table_id, order_number, table_code, order_type, pickup_token,
          status, station, priority, subtotal, discount, total,
          is_demo, customer_name, idempotency_key
        )
        VALUES (
          v_restaurant_id, NULL, v_order_number, 'Counter Pickup', 'counter_pickup', v_pickup_token,
          'New', v_first_station, 'normal', 0, 0, 0,
          v_is_demo, v_cust_name, v_idem_key
        )
        ON CONFLICT (restaurant_id, idempotency_key)
        WHERE idempotency_key IS NOT NULL
        DO NOTHING
        RETURNING id INTO v_order_id;
      ELSE
        INSERT INTO public.foodcraft_orders (
          restaurant_id, table_id, order_number, table_code, order_type, pickup_token,
          status, station, priority, subtotal, discount, total,
          is_demo, customer_name
        )
        VALUES (
          v_restaurant_id, NULL, v_order_number, 'Counter Pickup', 'counter_pickup', v_pickup_token,
          'New', v_first_station, 'normal', 0, 0, 0,
          v_is_demo, v_cust_name
        )
        RETURNING id INTO v_order_id;
      END IF;
      EXIT; -- insert succeeded or idempotency conflict returned NULL
    EXCEPTION WHEN unique_violation THEN
      GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;
      IF v_constraint = 'idx_fc_orders_pickup_token' AND v_pickup_tries < 5 THEN
        v_pickup_tries := v_pickup_tries + 1;
        v_pickup_token := foodcraft_private.generate_pickup_token();
        CONTINUE;
      ELSIF v_constraint = 'idx_fc_orders_order_number' AND v_order_num_tries < 5 THEN
        v_order_num_tries := v_order_num_tries + 1;
        v_order_number := foodcraft_private.generate_order_number();
        CONTINUE;
      END IF;
      RAISE;
    END;
  END LOOP;

  -- Duplicate idempotency hit: validate order_type + phone, then rotate & return tracking token
  IF v_order_id IS NULL THEN
    SELECT id, order_number, order_type, pickup_token, status, subtotal, discount, total, coupon_code
      INTO v_existing
    FROM public.foodcraft_orders
    WHERE restaurant_id = v_restaurant_id
      AND idempotency_key = v_idem_key;

    IF v_existing.order_type <> 'counter_pickup' THEN
      RAISE EXCEPTION 'Idempotency key mismatch for order type';
    END IF;

    SELECT customer_phone INTO v_invoice_phone
    FROM public.foodcraft_order_invoices
    WHERE restaurant_id = v_restaurant_id AND order_id = v_existing.id;

    IF v_invoice_phone IS DISTINCT FROM v_cust_phone THEN
      RAISE EXCEPTION 'Idempotency key mismatch';
    END IF;

    v_tracking_token := foodcraft_private.issue_tracking_token(v_restaurant_id, v_existing.id);

    RETURN jsonb_build_object(
      'order_id', v_existing.id,
      'order_number', v_existing.order_number,
      'order_type', 'counter_pickup',
      'table_code', 'Counter Pickup',
      'pickup_token', v_existing.pickup_token,
      'tracking_token', v_tracking_token,
      'status', v_existing.status,
      'subtotal', v_existing.subtotal,
      'discount', v_existing.discount,
      'total', v_existing.total,
      'coupon_code', v_existing.coupon_code,
      'duplicate', true
    );
  END IF;

  -- 6. Upsert customer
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

  -- 7. Validate items & compute authoritative DB prices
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

  -- 8. Validate coupon atomically (FOR UPDATE)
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

  -- 9. Finalize order header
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

  -- 10. Issue 256-bit tracking token (stores SHA-256 hash only)
  v_tracking_token := foodcraft_private.issue_tracking_token(v_restaurant_id, v_order_id);

  -- 11. Immutable invoice snapshot
  INSERT INTO public.foodcraft_order_invoices (
    restaurant_id, order_id, customer_name, customer_phone, customer_email
  )
  VALUES (
    v_restaurant_id, v_order_id, v_cust_name, v_cust_phone, v_cust_email
  );

  -- 12. Deduplicated email notification row
  INSERT INTO public.foodcraft_notifications (
    restaurant_id, order_id, channel, event_key, template_body, recipient, status
  )
  VALUES (
    v_restaurant_id, v_order_id, 'email', 'bill.email',
    'Digital invoice for pickup order ' || v_order_number || ' (Token: ' || v_pickup_token || ')',
    v_cust_email, 'not_connected'
  )
  ON CONFLICT (restaurant_id, order_id, event_key) WHERE order_id IS NOT NULL
  DO NOTHING;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'order_type', 'counter_pickup',
    'table_code', 'Counter Pickup',
    'pickup_token', v_pickup_token,
    'tracking_token', v_tracking_token,
    'status', 'New',
    'subtotal', v_subtotal,
    'discount', v_discount,
    'total', v_total,
    'coupon_code', v_coupon_applied,
    'duplicate', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.foodcraft_place_pickup_order(TEXT, JSONB, TEXT, JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.foodcraft_place_pickup_order(TEXT, JSONB, TEXT, JSONB, TEXT) TO anon, authenticated;

-- 8. Public zero-PII tracking lookup RPC
CREATE OR REPLACE FUNCTION public.foodcraft_get_tracked_order(
  p_tracking_token TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token       TEXT;
  v_token_hash  TEXT;
  v_rec         RECORD;
  v_items       JSONB;
BEGIN
  v_token := trim(COALESCE(p_tracking_token, ''));
  IF char_length(v_token) < 32 OR char_length(v_token) > 128 THEN
    RETURN NULL;
  END IF;

  v_token_hash := encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex');

  SELECT
    o.id, o.order_number, o.order_type, o.table_code, o.pickup_token,
    o.status, o.subtotal, o.discount, o.total, o.coupon_code,
    o.created_at, o.accepted_at, o.preparing_at, o.ready_at,
    o.served_at, o.collected_at, o.cancelled_at,
    r.name AS restaurant_name, r.address AS restaurant_address,
    t.expires_at
  INTO v_rec
  FROM public.foodcraft_order_tracking_tokens t
  JOIN public.foodcraft_orders o
    ON o.restaurant_id = t.restaurant_id AND o.id = t.order_id
  JOIN public.foodcraft_restaurants r
    ON r.id = o.restaurant_id
  WHERE t.token_hash = v_token_hash
    AND t.expires_at > now();

  IF v_rec.id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'name', oi.product_name,
        'qty', oi.quantity,
        'unit_price', oi.unit_price,
        'line_total', oi.line_total,
        'options', oi.selected_options
      ) ORDER BY oi.id
    ),
    '[]'::jsonb
  )
  INTO v_items
  FROM public.foodcraft_order_items oi
  WHERE oi.order_id = v_rec.id;

  -- Strictly NO customer_id, customer_name, phone, or email
  RETURN jsonb_build_object(
    'order_number', v_rec.order_number,
    'order_type', v_rec.order_type,
    'table_code', v_rec.table_code,
    'pickup_token', v_rec.pickup_token,
    'status', v_rec.status,
    'subtotal', v_rec.subtotal,
    'discount', v_rec.discount,
    'total', v_rec.total,
    'coupon_code', v_rec.coupon_code,
    'restaurant_name', v_rec.restaurant_name,
    'restaurant_address', v_rec.restaurant_address,
    'created_at', v_rec.created_at,
    'accepted_at', v_rec.accepted_at,
    'preparing_at', v_rec.preparing_at,
    'ready_at', v_rec.ready_at,
    'served_at', v_rec.served_at,
    'collected_at', v_rec.collected_at,
    'cancelled_at', v_rec.cancelled_at,
    'expires_at', v_rec.expires_at,
    'items', v_items
  );
END;
$$;

REVOKE ALL ON FUNCTION public.foodcraft_get_tracked_order(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.foodcraft_get_tracked_order(TEXT) TO anon, authenticated;
