-- ============================================================================
-- FOODCRAFT — Phase 3: Admin Authority, Cancellation Workflow & Audit Logs
-- Target project: gxeyxynpeckiacluhchl ONLY
-- Status: LOCAL FILE FOR REVIEW ONLY — NOT YET EXECUTED
-- Safety:
--   - Zero plaintext passwords or secret keys.
--   - Adds cancellation metadata (cancelled_by, cancellation_reason) on
--     foodcraft_orders (NO customer PII added to Realtime).
--   - Adds immutable public.foodcraft_audit_logs (Owner/Manager & Super Admin
--     SELECT only; zero anon/kitchen access; NOT in supabase_realtime).
--   - Adds foodcraft_tables.is_active & unique active table code per restaurant.
--   - Adds SECURITY DEFINER RPC public.foodcraft_cancel_order() enforcing
--     active staff role, restaurant isolation, mandatory reason, terminal-order
--     guard, and audit log entry atomically.
--   - Zero changes to unrelated public tables or PRIYATAMEDITS.
-- ============================================================================

-- 1. Cancellation columns on foodcraft_orders (NON-PII)
ALTER TABLE public.foodcraft_orders
  ADD COLUMN IF NOT EXISTS cancelled_by        UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;

-- 2. Table activation & duplicate table-code protection per restaurant
ALTER TABLE public.foodcraft_tables
  ADD COLUMN IF NOT EXISTS name      TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS idx_fc_tables_rest_code_upper
  ON public.foodcraft_tables (restaurant_id, upper(code));

-- 3. Immutable Audit Logs (NOT in supabase_realtime)
CREATE TABLE IF NOT EXISTS public.foodcraft_audit_logs (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id  UUID REFERENCES public.foodcraft_restaurants(id) ON DELETE SET NULL,
  actor_user_id  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role     TEXT NOT NULL,
  action         TEXT NOT NULL,
  entity_type    TEXT NOT NULL,
  entity_id      TEXT,
  metadata       JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fc_audit_rest_created
  ON public.foodcraft_audit_logs (restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fc_audit_created
  ON public.foodcraft_audit_logs (created_at DESC);

ALTER TABLE public.foodcraft_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.foodcraft_audit_logs FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "fc_audit_select_manager"     ON public.foodcraft_audit_logs;
DROP POLICY IF EXISTS "fc_audit_select_super_admin" ON public.foodcraft_audit_logs;

CREATE POLICY "fc_audit_select_manager" ON public.foodcraft_audit_logs
  FOR SELECT TO authenticated
  USING (restaurant_id IS NOT NULL AND foodcraft_private.is_manager_of(restaurant_id));

CREATE POLICY "fc_audit_select_super_admin" ON public.foodcraft_audit_logs
  FOR SELECT TO authenticated
  USING (foodcraft_private.is_super_admin());

-- 4. Guard trigger: prevent direct staff edits to cancelled_by / cancellation_reason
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
    IF NEW.restaurant_id           IS DISTINCT FROM OLD.restaurant_id
       OR NEW.table_id             IS DISTINCT FROM OLD.table_id
       OR NEW.table_code           IS DISTINCT FROM OLD.table_code
       OR NEW.order_number         IS DISTINCT FROM OLD.order_number
       OR NEW.order_type           IS DISTINCT FROM OLD.order_type
       OR NEW.pickup_token         IS DISTINCT FROM OLD.pickup_token
       OR NEW.subtotal             IS DISTINCT FROM OLD.subtotal
       OR NEW.discount             IS DISTINCT FROM OLD.discount
       OR NEW.total                IS DISTINCT FROM OLD.total
       OR NEW.coupon_code          IS DISTINCT FROM OLD.coupon_code
       OR NEW.is_demo              IS DISTINCT FROM OLD.is_demo
       OR NEW.customer_id          IS DISTINCT FROM OLD.customer_id
       OR NEW.customer_name        IS DISTINCT FROM OLD.customer_name
       OR NEW.idempotency_key      IS DISTINCT FROM OLD.idempotency_key
       OR NEW.accepted_at          IS DISTINCT FROM OLD.accepted_at
       OR NEW.preparing_at         IS DISTINCT FROM OLD.preparing_at
       OR NEW.ready_at             IS DISTINCT FROM OLD.ready_at
       OR NEW.served_at            IS DISTINCT FROM OLD.served_at
       OR NEW.collected_at         IS DISTINCT FROM OLD.collected_at
       OR NEW.cancelled_at         IS DISTINCT FROM OLD.cancelled_at
       OR NEW.cancelled_by         IS DISTINCT FROM OLD.cancelled_by
       OR NEW.cancellation_reason  IS DISTINCT FROM OLD.cancellation_reason THEN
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

-- 5. Secure RPC: public.foodcraft_cancel_order(p_order_id UUID, p_reason TEXT)
--    - Requires authenticated Super Admin or active Owner/Manager/Kitchen/Cashier
--      for the order's restaurant.
--    - Requires mandatory reason (min 5 chars, max 300 chars).
--    - Rejects already finalized orders (Served / Collected / Completed / Cancelled).
--    - Preserves original invoice snapshot untouched.
--    - Records atomic entry in public.foodcraft_audit_logs.
CREATE OR REPLACE FUNCTION public.foodcraft_cancel_order(
  p_order_id UUID,
  p_reason   TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid         UUID := (SELECT auth.uid());
  v_reason      TEXT := trim(COALESCE(p_reason, ''));
  v_order       RECORD;
  v_actor_role  TEXT;
  v_is_admin    BOOLEAN := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF char_length(v_reason) < 5 OR char_length(v_reason) > 300 THEN
    RAISE EXCEPTION 'Cancellation reason must be between 5 and 300 characters';
  END IF;

  SELECT id, restaurant_id, order_number, status
    INTO v_order
  FROM public.foodcraft_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF v_order.id IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  SELECT COALESCE(is_super_admin, false)
    INTO v_is_admin
  FROM public.foodcraft_profiles
  WHERE id = v_uid;

  IF v_is_admin THEN
    v_actor_role := 'super_admin';
  ELSE
    SELECT s.role
      INTO v_actor_role
    FROM public.foodcraft_staff s
    WHERE s.restaurant_id = v_order.restaurant_id
      AND s.user_id = v_uid
      AND s.status = 'active'
      AND s.role IN ('owner', 'manager', 'kitchen', 'cashier')
    LIMIT 1;
  END IF;

  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'Not authorized to cancel this order';
  END IF;

  IF v_order.status IN ('Served', 'Collected', 'Completed', 'Cancelled') THEN
    RAISE EXCEPTION 'Cannot cancel a finalized order (%)', v_order.status;
  END IF;

  PERFORM pg_catalog.set_config('foodcraft.internal_order_calc', 'true', true);
  UPDATE public.foodcraft_orders
     SET status              = 'Cancelled',
         cancelled_by        = v_uid,
         cancellation_reason = v_reason,
         cancelled_at        = now()
   WHERE id = v_order.id;
  PERFORM pg_catalog.set_config('foodcraft.internal_order_calc', 'false', true);

  INSERT INTO public.foodcraft_audit_logs (
    restaurant_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata
  )
  VALUES (
    v_order.restaurant_id,
    v_uid,
    v_actor_role,
    'order.cancelled',
    'foodcraft_orders',
    v_order.id::text,
    jsonb_build_object(
      'order_number', v_order.order_number,
      'previous_status', v_order.status,
      'reason', v_reason
    )
  );

  RETURN jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'status', 'Cancelled',
    'cancellation_reason', v_reason,
    'cancelled_at', now()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.foodcraft_cancel_order(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.foodcraft_cancel_order(UUID, TEXT) TO authenticated;
