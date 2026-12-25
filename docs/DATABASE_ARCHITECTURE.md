# FOODCRAFT — Database Architecture Document

**Version:** 1.0 (Day 1 Foundation)  
**Target Engine:** PostgreSQL 15+ (compatible with Supabase, Neon, AWS RDS, or self-hosted Postgres)  
**Isolation Strategy:** Shared Database, Shared Schema with strict `restaurant_id` Tenant Discriminator + Row-Level Security (RLS)  
**Primary Keys:** UUIDv7 (time-ordered, index-friendly) or `gen_random_uuid()` fallback  
**Timestamps:** `timestamptz` (UTC everywhere)  
**Monetary Values:** `BIGINT` stored in minor units (e.g., cents / paise) alongside ISO-4217 `currency_code` (`CHAR(3)`) to eliminate floating-point rounding bugs.

---

## 1. Architectural Principles

1. **Strict Multi-Tenancy:** Every tenant-scoped table includes `restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE`. Composite indexes lead with `restaurant_id`.
2. **Row-Level Security (RLS):** Enabled on all tenant-scoped tables. Application requests set `app.current_restaurant_id` (or use JWT claims via Supabase Auth) inside a transaction. Super Admins operate through a dedicated service role with audit logging.
3. **Provider Agnosticism:** Payment gateways (Stripe, Razorpay, etc.) and messaging providers (WhatsApp Business Cloud API, Twilio, etc.) are modeled as abstract provider records and webhook logs—never hardcoded to a single vendor or secret key.
4. **Immutable Audit Trail:** Critical financial, inventory, and access-control changes are append-only (`stock_movements`, `payment_events`, `audit_logs`).
5. **Idempotency:** External webhooks and order submissions enforce unique `idempotency_key` / `provider_event_id` constraints to safely handle retries.
6. **Soft Deletes Where Needed:** Catalog entities (`menu_items`, `tables`, `ingredients`, `staff_memberships`) use `deleted_at` so historical orders and analytics remain referentially intact.

---

## 2. High-Level Entity Relationship Diagram

```mermaid
erDiagram
    PLANS ||--o{ SUBSCRIPTIONS : defines
    RESTAURANTS ||--o{ SUBSCRIPTIONS : holds
    RESTAURANTS ||--|| RESTAURANT_BRANDING : customizes
    RESTAURANTS ||--o{ RESTAURANT_STAFF : employs
    USERS ||--o{ RESTAURANT_STAFF : joins
    RESTAURANTS ||--o{ DINING_TABLES : contains
    DINING_TABLES ||--o{ TABLE_SESSIONS : opens
    TABLE_SESSIONS ||--o{ ORDERS : generates
    RESTAURANTS ||--o{ MENU_CATEGORIES : organizes
    MENU_CATEGORIES ||--o{ MENU_ITEMS : lists
    MENU_ITEMS ||--o{ MENU_ITEM_MODIFIER_GROUPS : configures
    MODIFIER_GROUPS ||--o{ MODIFIER_OPTIONS : contains
    MENU_ITEMS ||--o{ ITEM_RECIPES : consumes
    INGREDIENTS ||--o{ ITEM_RECIPES : used_in
    INGREDIENTS ||--o{ STOCK_MOVEMENTS : tracks
    ORDERS ||--o{ ORDER_ITEMS : includes
    ORDER_ITEMS ||--o{ ORDER_ITEM_MODIFIERS : selects
    ORDERS ||--o{ KITCHEN_TICKETS : routes_to
    KITCHEN_STATIONS ||--o{ KITCHEN_TICKETS : handles
    ORDERS ||--o{ PAYMENTS : settles
    RESTAURANTS ||--o{ NOTIFICATION_LOGS : emits
    RESTAURANTS ||--o{ DAILY_SALES_METRICS : summarizes
```

---

## 3. Mandatory Module Schemas

### Module 1: Multi-Restaurant SaaS (Tenants)

```sql
CREATE TABLE restaurants (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            TEXT NOT NULL UNIQUE,           -- e.g. 'saffron-hearth'
    name            TEXT NOT NULL,
    legal_name      TEXT,
    timezone        TEXT NOT NULL DEFAULT 'UTC',
    currency_code   CHAR(3) NOT NULL DEFAULT 'USD',
    country_code    CHAR(2) NOT NULL DEFAULT 'US',
    phone           TEXT,
    email           TEXT,
    address_json    JSONB NOT NULL DEFAULT '{}'::jsonb,
    status          TEXT NOT NULL DEFAULT 'onboarding'
                    CHECK (status IN ('onboarding', 'active', 'suspended', 'archived')),
    settings_json   JSONB NOT NULL DEFAULT '{}'::jsonb, -- tax rules, service charge, tip presets
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);

CREATE TABLE restaurant_domains (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    domain          TEXT NOT NULL UNIQUE,
    is_primary      BOOLEAN NOT NULL DEFAULT false,
    verified_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Module 2: Restaurant-Wise Branding

```sql
CREATE TABLE restaurant_branding (
    restaurant_id       UUID PRIMARY KEY REFERENCES restaurants(id) ON DELETE CASCADE,
    logo_url            TEXT,
    favicon_url         TEXT,
    hero_image_url      TEXT,
    primary_color       TEXT NOT NULL DEFAULT '#132238', -- Deep Navy
    accent_color        TEXT NOT NULL DEFAULT '#E06D3B', -- Warm Orange
    background_color    TEXT NOT NULL DEFAULT '#FAF6F0', -- Cream
    surface_color       TEXT NOT NULL DEFAULT '#FFFFFF',
    font_heading        TEXT NOT NULL DEFAULT 'Plus Jakarta Sans',
    font_body           TEXT NOT NULL DEFAULT 'Inter',
    tagline             TEXT,
    receipt_footer      TEXT,
    social_links_json   JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Module 3: Staff Management & RBAC

```sql
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT UNIQUE,
    phone           TEXT UNIQUE,
    full_name       TEXT NOT NULL,
    avatar_url      TEXT,
    is_super_admin  BOOLEAN NOT NULL DEFAULT false,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE roles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID REFERENCES restaurants(id) ON DELETE CASCADE, -- NULL = system role template
    key             TEXT NOT NULL, -- 'owner', 'manager', 'kitchen', 'cashier', 'waiter'
    name            TEXT NOT NULL,
    permissions     JSONB NOT NULL DEFAULT '[]'::jsonb,
    UNIQUE (restaurant_id, key)
);

CREATE TABLE restaurant_staff (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id         UUID NOT NULL REFERENCES roles(id),
    station_id      UUID, -- Optional default KDS station
    pin_hash        TEXT, -- Optional fast POS/KDS switch PIN (hashed, never plaintext)
    status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('invited', 'active', 'inactive')),
    joined_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (restaurant_id, user_id)
);

CREATE TABLE staff_shifts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    staff_id        UUID NOT NULL REFERENCES restaurant_staff(id) ON DELETE CASCADE,
    clock_in_at     TIMESTAMPTZ NOT NULL,
    clock_out_at    TIMESTAMPTZ,
    notes           TEXT
);
```

### Module 4: Food Menu & Customization

```sql
CREATE TABLE menu_categories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    description     TEXT,
    image_url       TEXT,
    sort_order      INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    available_from  TIME,
    available_until TIME,
    deleted_at      TIMESTAMPTZ
);

CREATE TABLE menu_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    category_id     UUID NOT NULL REFERENCES menu_categories(id),
    station_id      UUID, -- FK to kitchen_stations(id)
    sku             TEXT,
    name            TEXT NOT NULL,
    description     TEXT,
    image_url       TEXT,
    base_price      BIGINT NOT NULL CHECK (base_price >= 0),
    tax_rate_bps    INT NOT NULL DEFAULT 0, -- basis points (e.g. 500 = 5.00%)
    prep_time_min   INT NOT NULL DEFAULT 15,
    dietary_tags    TEXT[] NOT NULL DEFAULT '{}', -- e.g. {'veg','vegan','gluten-free','spicy'}
    allergens       TEXT[] NOT NULL DEFAULT '{}',
    is_available    BOOLEAN NOT NULL DEFAULT true,
    is_featured     BOOLEAN NOT NULL DEFAULT false,
    sort_order      INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);

CREATE TABLE modifier_groups (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            TEXT NOT NULL, -- e.g. 'Portion Size', 'Spice Level', 'Add-ons'
    selection_type  TEXT NOT NULL CHECK (selection_type IN ('single', 'multiple')),
    min_select      INT NOT NULL DEFAULT 0,
    max_select      INT NOT NULL DEFAULT 1,
    is_required     BOOLEAN NOT NULL DEFAULT false,
    sort_order      INT NOT NULL DEFAULT 0
);

CREATE TABLE modifier_options (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    group_id        UUID NOT NULL REFERENCES modifier_groups(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    price_delta     BIGINT NOT NULL DEFAULT 0, -- can be 0 or positive (or negative for removal)
    is_default      BOOLEAN NOT NULL DEFAULT false,
    is_available    BOOLEAN NOT NULL DEFAULT true,
    sort_order      INT NOT NULL DEFAULT 0
);

CREATE TABLE menu_item_modifier_groups (
    menu_item_id        UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    modifier_group_id   UUID NOT NULL REFERENCES modifier_groups(id) ON DELETE CASCADE,
    sort_order          INT NOT NULL DEFAULT 0,
    PRIMARY KEY (menu_item_id, modifier_group_id)
);
```

### Module 5: QR Table Ordering

```sql
CREATE TABLE dining_tables (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    table_code      TEXT NOT NULL, -- e.g. 'T-01', 'PATIO-4'
    zone            TEXT NOT NULL DEFAULT 'Main Hall',
    capacity        INT NOT NULL DEFAULT 4,
    qr_token        TEXT NOT NULL UNIQUE, -- opaque signed token embedded in QR URL
    qr_active       BOOLEAN NOT NULL DEFAULT true,
    status          TEXT NOT NULL DEFAULT 'available'
                    CHECK (status IN ('available', 'occupied', 'reserved', 'cleaning')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ,
    UNIQUE (restaurant_id, table_code)
);

CREATE TABLE table_sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    table_id        UUID NOT NULL REFERENCES dining_tables(id),
    guest_count     INT,
    guest_phone     TEXT, -- optional, for WhatsApp order/bill updates (with consent)
    whatsapp_opt_in BOOLEAN NOT NULL DEFAULT false,
    opened_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at       TIMESTAMPTZ,
    status          TEXT NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open', 'billing', 'closed'))
);

CREATE TABLE orders (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id       UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    session_id          UUID REFERENCES table_sessions(id),
    table_id            UUID REFERENCES dining_tables(id),
    order_number        TEXT NOT NULL, -- human-readable daily sequence e.g. 'FC-1042'
    channel             TEXT NOT NULL DEFAULT 'qr_table'
                        CHECK (channel IN ('qr_table', 'pos', 'takeaway', 'delivery')),
    status              TEXT NOT NULL DEFAULT 'placed'
                        CHECK (status IN ('draft', 'placed', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled')),
    payment_status      TEXT NOT NULL DEFAULT 'unpaid'
                        CHECK (payment_status IN ('unpaid', 'pending', 'partially_paid', 'paid', 'refunded')),
    subtotal            BIGINT NOT NULL DEFAULT 0,
    discount_total      BIGINT NOT NULL DEFAULT 0,
    tax_total           BIGINT NOT NULL DEFAULT 0,
    service_charge      BIGINT NOT NULL DEFAULT 0,
    tip_total           BIGINT NOT NULL DEFAULT 0,
    grand_total         BIGINT NOT NULL DEFAULT 0,
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    customer_note       TEXT,
    idempotency_key     TEXT,
    placed_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (restaurant_id, idempotency_key)
);

CREATE TABLE order_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id    UUID NOT NULL REFERENCES menu_items(id),
    item_name_snap  TEXT NOT NULL, -- snapshot at order time
    unit_price_snap BIGINT NOT NULL,
    quantity        INT NOT NULL CHECK (quantity > 0),
    line_total      BIGINT NOT NULL,
    special_note    TEXT,
    prep_status     TEXT NOT NULL DEFAULT 'queued'
                    CHECK (prep_status IN ('queued', 'preparing', 'ready', 'served', 'cancelled'))
);

CREATE TABLE order_item_modifiers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id       UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    modifier_option_id  UUID NOT NULL REFERENCES modifier_options(id),
    option_name_snap    TEXT NOT NULL,
    price_delta_snap    BIGINT NOT NULL DEFAULT 0
);
```

### Module 6: Kitchen Display System (KDS)

```sql
CREATE TABLE kitchen_stations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            TEXT NOT NULL, -- e.g. 'Hot Grill', 'Cold Pantry', 'Beverages', 'Tandoor'
    sla_minutes     INT NOT NULL DEFAULT 15,
    display_color   TEXT NOT NULL DEFAULT '#E06D3B',
    is_active       BOOLEAN NOT NULL DEFAULT true,
    sort_order      INT NOT NULL DEFAULT 0
);

CREATE TABLE kitchen_tickets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    station_id      UUID NOT NULL REFERENCES kitchen_stations(id),
    ticket_number   TEXT NOT NULL,
    priority        TEXT NOT NULL DEFAULT 'normal'
                    CHECK (priority IN ('normal', 'rush', 'vip')),
    status          TEXT NOT NULL DEFAULT 'new'
                    CHECK (status IN ('new', 'preparing', 'ready', 'bumped', 'cancelled')),
    assigned_staff  UUID REFERENCES restaurant_staff(id),
    fired_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    started_at      TIMESTAMPTZ,
    ready_at        TIMESTAMPTZ,
    bumped_at       TIMESTAMPTZ
);

CREATE TABLE kitchen_ticket_items (
    ticket_id       UUID NOT NULL REFERENCES kitchen_tickets(id) ON DELETE CASCADE,
    order_item_id   UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    PRIMARY KEY (ticket_id, order_item_id)
);
```

### Module 7: WhatsApp Notifications

```sql
CREATE TABLE notification_templates (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id       UUID REFERENCES restaurants(id) ON DELETE CASCADE, -- NULL = global template
    channel             TEXT NOT NULL CHECK (channel IN ('whatsapp', 'sms', 'email')),
    event_key           TEXT NOT NULL, -- 'order.confirmed', 'order.ready', 'bill.sent', 'inventory.low'
    provider_template   TEXT,          -- external approved template name
    body_preview        TEXT NOT NULL,
    language_code       TEXT NOT NULL DEFAULT 'en',
    is_active           BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE notification_outbox (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id       UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    channel             TEXT NOT NULL CHECK (channel IN ('whatsapp', 'sms', 'email')),
    recipient_phone     TEXT,
    recipient_email     TEXT,
    template_id         UUID REFERENCES notification_templates(id),
    payload_json        JSONB NOT NULL DEFAULT '{}'::jsonb,
    status              TEXT NOT NULL DEFAULT 'queued'
                        CHECK (status IN ('queued', 'processing', 'sent', 'delivered', 'read', 'failed')),
    provider_message_id TEXT,
    attempts            INT NOT NULL DEFAULT 0,
    last_error          TEXT,
    scheduled_for       TIMESTAMPTZ NOT NULL DEFAULT now(),
    sent_at             TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Module 8: Online Payments

```sql
CREATE TABLE payments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id       UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    order_id            UUID NOT NULL REFERENCES orders(id),
    provider            TEXT NOT NULL, -- 'stripe', 'razorpay', 'cash', 'upi_manual'
    provider_payment_id TEXT,
    method              TEXT NOT NULL CHECK (method IN ('card', 'upi', 'wallet', 'cash', 'bank_transfer')),
    amount              BIGINT NOT NULL CHECK (amount > 0),
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    status              TEXT NOT NULL DEFAULT 'initiated'
                        CHECK (status IN ('initiated', 'authorized', 'captured', 'failed', 'refunded', 'partially_refunded')),
    idempotency_key     TEXT UNIQUE,
    metadata_json       JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE payment_webhook_events (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider            TEXT NOT NULL,
    provider_event_id   TEXT NOT NULL,
    event_type          TEXT NOT NULL,
    payload_json        JSONB NOT NULL,
    processed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (provider, provider_event_id)
);

CREATE TABLE refunds (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id       UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    payment_id          UUID NOT NULL REFERENCES payments(id),
    amount              BIGINT NOT NULL CHECK (amount > 0),
    reason              TEXT,
    status              TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'succeeded', 'failed')),
    provider_refund_id  TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Module 9: Inventory & Recipe Costing

```sql
CREATE TABLE suppliers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    contact_name    TEXT,
    phone           TEXT,
    email           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ingredients (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id       UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    supplier_id         UUID REFERENCES suppliers(id),
    name                TEXT NOT NULL,
    sku                 TEXT,
    unit                TEXT NOT NULL, -- 'g', 'kg', 'ml', 'l', 'pcs'
    current_stock       NUMERIC(12, 3) NOT NULL DEFAULT 0,
    reorder_level       NUMERIC(12, 3) NOT NULL DEFAULT 0,
    unit_cost           BIGINT NOT NULL DEFAULT 0, -- minor units per unit
    is_active           BOOLEAN NOT NULL DEFAULT true,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE item_recipes (
    menu_item_id        UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    ingredient_id       UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    quantity_required   NUMERIC(12, 3) NOT NULL CHECK (quantity_required > 0),
    PRIMARY KEY (menu_item_id, ingredient_id)
);

CREATE TABLE stock_movements (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    ingredient_id   UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    movement_type   TEXT NOT NULL
                    CHECK (movement_type IN ('purchase', 'order_deduction', 'waste', 'adjustment', 'return')),
    quantity_delta  NUMERIC(12, 3) NOT NULL, -- negative for usage/waste, positive for restock
    reference_type  TEXT, -- 'order', 'purchase_order', 'manual'
    reference_id    UUID,
    note            TEXT,
    created_by      UUID REFERENCES restaurant_staff(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Module 10: Subscription Management (SaaS Billing)

```sql
CREATE TABLE plans (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                TEXT NOT NULL UNIQUE, -- 'starter', 'growth', 'enterprise'
    name                TEXT NOT NULL,
    monthly_price       BIGINT NOT NULL DEFAULT 0,
    yearly_price        BIGINT NOT NULL DEFAULT 0,
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    max_tables          INT,
    max_staff           INT,
    max_menu_items      INT,
    features_json       JSONB NOT NULL DEFAULT '{}'::jsonb, -- kds, whatsapp, inventory, custom_domain
    is_active           BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE subscriptions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id       UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    plan_id             UUID NOT NULL REFERENCES plans(id),
    billing_cycle       TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
    status              TEXT NOT NULL
                        CHECK (status IN ('trialing', 'active', 'past_due', 'canceled', 'expired')),
    current_period_start TIMESTAMPTZ NOT NULL,
    current_period_end   TIMESTAMPTZ NOT NULL,
    trial_ends_at       TIMESTAMPTZ,
    external_sub_id     TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE saas_invoices (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id       UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    subscription_id     UUID NOT NULL REFERENCES subscriptions(id),
    invoice_number      TEXT NOT NULL UNIQUE,
    amount_due          BIGINT NOT NULL,
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    status              TEXT NOT NULL CHECK (status IN ('draft', 'open', 'paid', 'void', 'uncollectible')),
    issued_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    paid_at             TIMESTAMPTZ
);
```

### Module 11: Analytics & Audit Logs

```sql
CREATE TABLE daily_sales_metrics (
    restaurant_id       UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    metric_date         DATE NOT NULL,
    total_orders        INT NOT NULL DEFAULT 0,
    completed_orders    INT NOT NULL DEFAULT 0,
    cancelled_orders    INT NOT NULL DEFAULT 0,
    gross_revenue       BIGINT NOT NULL DEFAULT 0,
    net_revenue         BIGINT NOT NULL DEFAULT 0,
    tax_collected       BIGINT NOT NULL DEFAULT 0,
    avg_order_value     BIGINT NOT NULL DEFAULT 0,
    avg_kds_prep_sec    INT,
    top_item_id         UUID REFERENCES menu_items(id),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (restaurant_id, metric_date)
);

CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID REFERENCES restaurants(id) ON DELETE SET NULL,
    actor_user_id   UUID REFERENCES users(id) ON DELETE SET NULL,
    action          TEXT NOT NULL, -- e.g. 'menu.price_updated', 'tenant.suspended'
    entity_type     TEXT NOT NULL,
    entity_id       UUID,
    diff_json       JSONB,
    ip_address      INET,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 4. Indexing & Performance Strategy

- **Tenant-first composite indexes:**
  - `CREATE INDEX idx_orders_tenant_status_time ON orders (restaurant_id, status, placed_at DESC);`
  - `CREATE INDEX idx_kds_tickets_station_active ON kitchen_tickets (restaurant_id, station_id, status, fired_at ASC) WHERE status IN ('new', 'preparing', 'ready');`
  - `CREATE INDEX idx_menu_items_tenant_cat ON menu_items (restaurant_id, category_id, sort_order) WHERE deleted_at IS NULL;`
  - `CREATE INDEX idx_stock_movements_item_time ON stock_movements (restaurant_id, ingredient_id, created_at DESC);`
  - `CREATE INDEX idx_notification_outbox_queue ON notification_outbox (status, scheduled_for) WHERE status = 'queued';`
- **Row-Level Security Example:**
  ```sql
  ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

  CREATE POLICY tenant_isolation_orders ON orders
      USING (restaurant_id = current_setting('app.current_restaurant_id', true)::uuid);
  ```

---

## 5. Realtime & Event Flow (Future Backend Integration)

1. Guest scans QR (`/menu/:slug?table=T-04`) -> creates/resumes `table_sessions`.
2. Order placed -> atomic transaction inserts `orders`, `order_items`, `order_item_modifiers`, routes `kitchen_tickets` per `station_id`, and enqueues `notification_outbox` event (`order.confirmed`).
3. Database change event / WebSocket broadcasts new ticket to KDS screen filtered by `(restaurant_id, station_id)`.
4. KDS marks ticket `ready` -> triggers `order.ready` notification and updates table/waiter view.
5. Order completed -> deducts `item_recipes` quantities via `stock_movements` (`order_deduction`) and updates `daily_sales_metrics` via background worker or scheduled rollup.

---

## 6. Security Checklist

- Store all API keys (payment gateway, WhatsApp provider, SMTP) in environment variables / secret manager — **never** in client bundles or database plaintext columns.
- Verify webhook HMAC signatures before mutating `payments` or `notification_outbox`.
- Use opaque, unguessable `qr_token` values on `dining_tables` (do not expose sequential DB IDs in QR URLs).
- Enforce rate limiting on public QR ordering endpoints and OTP/auth routes.
- Encrypt PII at rest and retain WhatsApp opt-in timestamps for compliance.
