# Nirmal Sweets & Namkeen

**Since 1989 — A Taste of Tradition**

Rewa Road, Manikpur, Muzaffarpur, Bihar 843126, India.

A modern restaurant ordering and management web application built with **React**, **Vite**, **Tailwind CSS**, and **Supabase**.

## Ordering Model

**Dine In & Counter Pickup Only — No Home Delivery.**

- **Dine In:** Guests scan their table QR code to browse the menu, customize items, and place orders directly to their table.
- **Counter Pickup:** Guests order online and collect directly from the restaurant counter using a unique pickup token (`PK-XXXX-XXXX`).

## Key Features

- **Customer Experience**
  - Cinematic Warm Heritage intro animation (once per session, skip option, reduced-motion support)
  - Full menu browsing with search, categories (`Sweets`, `Namkeen`, `Bakery`, `Fast Food`, `Drinks`), and item customization
  - Cart & Counter Pickup checkout with mandatory customer details, coupon support, and idempotency protection
  - QR camera scanner (`/scan`) and table-locked Dine-In QR ordering (`/qr`)
  - Dedicated Order Confirmation (`/order-success/:orderId`) with downloadable digital invoice
  - Zero-PII cross-device order tracking (`/track-order/:trackingToken`)
  - Order history (`/orders`) and interactive find-our-restaurant map (`/contact`)
- **Operations & Management**
  - Role-protected Owner Dashboard (`/owner`) with Orders, Menu, QR Tables, Stock, Staff, Coupons, Customers (CRM), and Settings
  - Dark-theme Kitchen Display System (`/kitchen`) with live status workflows:
    - Dine In: `New → Accepted → Preparing → Ready → Served`
    - Counter Pickup: `New → Accepted → Preparing → Ready → Collected`
  - Supabase Auth role enforcement and PostgreSQL Row Level Security (RLS)

## Database Migrations

Applied migrations are stored in `supabase/migrations/`:

1. `20261225_001_foodcraft_schema.sql` — Core tables, tenant isolation, RLS policies, and guard triggers
2. `20261225_002_foodcraft_seed_nirmal.sql` — Initial Nirmal Sweets & Namkeen demo catalog, tables, QR codes, and coupons
3. `20261226_003_foodcraft_customers_crm.sql` — Restaurant-scoped customer records, immutable invoices, notification deduplication, and `v2` order RPC
4. `20261226_004_foodcraft_pickup_tracking.sql` — Counter Pickup RPC, strict `pickup_token` constraints, `order_number` collision retries, status workflow timestamps, and hashed cross-device tracking tokens

## Local Development

```bash
npm install
npm run dev
```

Create `.env.local` (never commit this file):

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

## Production Build

```bash
npm run build
```

## Privacy & Security Notes

- Never commit `.env.local`, service role keys, database passwords, or credentials.
- Tracking links use SHA-256 hashed 256-bit tokens and never expose customer phone numbers, emails, or names.
- Demo prices and sample products should be confirmed by restaurant staff before public launch.
