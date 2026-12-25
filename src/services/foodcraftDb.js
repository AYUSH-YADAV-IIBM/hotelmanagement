import { supabase, isSupabaseConfigured } from '../lib/supabase';

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.');
  }
  return supabase;
}

/** Map a foodcraft_products DB row into the shape the UI expects. */
export function mapProductRow(row, categorySlugById = {}) {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    categoryId: categorySlugById[row.category_id] || 'sweets',
    categoryUuid: row.category_id,
    name: row.name,
    description: row.description || '',
    price: Number(row.price),
    unitLabel: row.unit_label || '',
    prepMinutes: row.prep_minutes || 10,
    station: row.station || 'Fast Food & Chaat',
    image: row.image_url || '/images/thali-hero.jpg',
    dietary: Array.isArray(row.dietary_tags) ? row.dietary_tags : [],
    modifierGroups: Array.isArray(row.modifier_groups) ? row.modifier_groups : [],
    isAvailable: row.is_available,
    isDemo: row.is_demo,
  };
}

export async function fetchRestaurantBySlug(slug = 'nirmal-sweets-namkeen') {
  const client = requireClient();
  const { data, error } = await client
    .from('foodcraft_restaurants')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchMenuByRestaurant(restaurantId) {
  const client = requireClient();
  const [catRes, prodRes] = await Promise.all([
    client
      .from('foodcraft_categories')
      .select('id, slug, name, sort_order, is_active')
      .eq('restaurant_id', restaurantId)
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    client
      .from('foodcraft_products')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .eq('is_available', true)
      .order('name', { ascending: true }),
  ]);

  if (catRes.error) throw catRes.error;
  if (prodRes.error) throw prodRes.error;

  const slugById = {};
  const categories = (catRes.data || []).map((c) => {
    slugById[c.id] = c.slug;
    return { id: c.slug, uuid: c.id, name: c.name, sortOrder: c.sort_order };
  });

  const products = (prodRes.data || []).map((p) => mapProductRow(p, slugById));
  return { categories, products, categorySlugById: slugById };
}

export async function fetchTablesAndQRCodes(restaurantId) {
  const client = requireClient();
  const [tblRes, qrRes] = await Promise.all([
    client
      .from('foodcraft_tables')
      .select('id, code, seats, status')
      .eq('restaurant_id', restaurantId)
      .order('code', { ascending: true }),
    client
      .from('foodcraft_qr_codes')
      .select('id, table_id, qr_token, target_path, is_active')
      .eq('restaurant_id', restaurantId)
      .eq('is_active', true),
  ]);

  if (tblRes.error) throw tblRes.error;
  if (qrRes.error) throw qrRes.error;

  const qrByTableId = {};
  (qrRes.data || []).forEach((q) => {
    qrByTableId[q.table_id] = q;
  });

  return (tblRes.data || []).map((t) => ({
    id: t.id,
    code: t.code,
    seats: t.seats,
    status: t.status,
    qrToken: qrByTableId[t.id]?.qr_token || null,
    targetPath: qrByTableId[t.id]?.target_path || `/qr?table=${t.code}`,
  }));
}

/**
 * Validates a QR token (or falls back to looking up the active QR token for a table code).
 * Always returns null when a token is invalid, inactive, or has been rotated.
 */
export async function resolveQRSession({ token, tableCode, restaurantSlug = 'nirmal-sweets-namkeen' }) {
  const client = requireClient();

  if (token) {
    const { data: qrRow, error: qrErr } = await client
      .from('foodcraft_qr_codes')
      .select('id, restaurant_id, table_id, qr_token, is_active')
      .eq('qr_token', token)
      .eq('is_active', true)
      .maybeSingle();

    if (qrErr) throw qrErr;
    if (!qrRow) return { valid: false, reason: 'This QR code is invalid or has been rotated.' };

    const [restRes, tblRes] = await Promise.all([
      client.from('foodcraft_restaurants').select('*').eq('id', qrRow.restaurant_id).maybeSingle(),
      client.from('foodcraft_tables').select('*').eq('id', qrRow.table_id).maybeSingle(),
    ]);
    if (restRes.error) throw restRes.error;
    if (tblRes.error) throw tblRes.error;
    if (!restRes.data || !tblRes.data) {
      return { valid: false, reason: 'Restaurant or table for this QR code was not found.' };
    }

    return {
      valid: true,
      restaurant: restRes.data,
      table: tblRes.data,
      qrToken: qrRow.qr_token,
    };
  }

  // Fallback when opened via /qr?table=T-01 (no ?token= param yet)
  const restaurant = await fetchRestaurantBySlug(restaurantSlug);
  if (!restaurant) return { valid: false, reason: 'Restaurant not found.' };

  const targetCode = (tableCode || 'T-01').toUpperCase();
  const { data: tblRow, error: tblErr } = await client
    .from('foodcraft_tables')
    .select('*')
    .eq('restaurant_id', restaurant.id)
    .eq('code', targetCode)
    .maybeSingle();
  if (tblErr) throw tblErr;
  if (!tblRow) return { valid: false, reason: `Table ${targetCode} was not found.` };

  const { data: qrRow, error: qrErr } = await client
    .from('foodcraft_qr_codes')
    .select('qr_token, is_active')
    .eq('table_id', tblRow.id)
    .eq('is_active', true)
    .maybeSingle();
  if (qrErr) throw qrErr;
  if (!qrRow) return { valid: false, reason: `No active QR code found for Table ${targetCode}.` };

  return {
    valid: true,
    restaurant,
    table: tblRow,
    qrToken: qrRow.qr_token,
  };
}

/**
 * Calls the hardened server-side RPC public.foodcraft_place_order.
 * Prices, modifier rules, coupons, and restaurant_id are ALL verified on Postgres.
 */
export async function placeOrderViaRpc({ qrToken, items, couponCode = null }) {
  const client = requireClient();
  const rpcItems = items.map((entry) => ({
    product_id: entry.item.id,
    quantity: entry.quantity,
    option_ids: (entry.options || []).map((o) => o.id).filter(Boolean),
    note: entry.note || '',
  }));

  const { data, error } = await client.rpc('foodcraft_place_order', {
    p_qr_token: qrToken,
    p_items: rpcItems,
    p_coupon_code: couponCode || null,
  });

  if (error) throw error;
  return data;
}

/**
 * Calls the CRM v3 RPC public.foodcraft_place_order_v2 with server-side customer
 * validation, atomic idempotency, invoice snapshot, and Realtime-safe order creation.
 */
export async function placeOrderV2ViaRpc({
  qrToken,
  items,
  couponCode = null,
  customer,
  idempotencyKey,
}) {
  const client = requireClient();
  const rpcItems = items.map((entry) => ({
    product_id: entry.item.id,
    quantity: entry.quantity,
    option_ids: (entry.options || []).map((o) => o.id).filter(Boolean),
    note: entry.note || '',
  }));

  const { data, error } = await client.rpc('foodcraft_place_order_v2', {
    p_qr_token: qrToken,
    p_items: rpcItems,
    p_coupon_code: couponCode || null,
    p_customer: {
      full_name: customer.fullName,
      phone: customer.phone,
      email: customer.email,
      marketing_consent: Boolean(customer.marketingConsent),
    },
    p_idempotency_key: idempotencyKey || null,
  });

  if (error) throw error;
  return data;
}

/**
 * Calls Phase 2 RPC public.foodcraft_place_pickup_order (counter_pickup ONLY).
 * Server generates 40-bit pickup_token (PK-XXXX-XXXX), validates prices/coupons,
 * saves invoice snapshot, and returns a 256-bit cross-device tracking_token.
 */
export async function placePickupOrderViaRpc({
  restaurantSlug,
  items,
  couponCode = null,
  customer,
  idempotencyKey,
}) {
  const client = requireClient();
  const rpcItems = items.map((entry) => ({
    product_id: entry.item.id,
    quantity: entry.quantity,
    option_ids: (entry.options || []).map((o) => o.id).filter(Boolean),
    note: entry.note || '',
  }));

  const { data, error } = await client.rpc('foodcraft_place_pickup_order', {
    p_restaurant_slug: restaurantSlug,
    p_items: rpcItems,
    p_coupon_code: couponCode || null,
    p_customer: {
      full_name: customer.fullName,
      phone: customer.phone,
      email: customer.email,
      marketing_consent: Boolean(customer.marketingConsent),
    },
    p_idempotency_key: idempotencyKey || null,
  });

  if (error) throw error;
  return data;
}

/**
 * Public zero-PII cross-device tracking lookup via SHA-256 token verification.
 * Returns null if token is invalid, malformed, or expired.
 */
export async function fetchTrackedOrder(trackingToken) {
  const client = requireClient();
  const cleaned = (trackingToken || '').trim();
  if (cleaned.length < 32 || cleaned.length > 128) return null;

  const { data, error } = await client.rpc('foodcraft_get_tracked_order', {
    p_tracking_token: cleaned,
  });

  if (error) throw error;
  return data || null;
}

/**
 * Owner/Manager-only CRM fetch (RLS-protected).
 * Computes total_orders & total_spent from non-cancelled foodcraft_orders so
 * cancelled orders never leave drifted counters.
 */
export async function fetchCustomersWithStats(restaurantId) {
  const client = requireClient();
  const [custRes, ordRes] = await Promise.all([
    client
      .from('foodcraft_customers')
      .select('id, full_name, phone, email, marketing_consent, consent_updated_at, consent_withdrawn_at, first_order_at, last_order_at')
      .eq('restaurant_id', restaurantId)
      .order('last_order_at', { ascending: false }),
    client
      .from('foodcraft_orders')
      .select('customer_id, total, status')
      .eq('restaurant_id', restaurantId)
      .neq('status', 'Cancelled'),
  ]);

  if (custRes.error) throw custRes.error;
  if (ordRes.error) throw ordRes.error;

  const statsByCust = {};
  (ordRes.data || []).forEach((o) => {
    if (!o.customer_id) return;
    if (!statsByCust[o.customer_id]) statsByCust[o.customer_id] = { count: 0, spent: 0 };
    statsByCust[o.customer_id].count += 1;
    statsByCust[o.customer_id].spent += Number(o.total || 0);
  });

  return (custRes.data || []).map((c) => ({
    id: c.id,
    fullName: c.full_name,
    phone: c.phone,
    email: c.email,
    marketingConsent: c.marketing_consent,
    consentUpdatedAt: c.consent_updated_at,
    consentWithdrawnAt: c.consent_withdrawn_at,
    firstOrderAt: c.first_order_at,
    lastOrderAt: c.last_order_at,
    totalOrders: statsByCust[c.id]?.count || 0,
    totalSpent: statsByCust[c.id]?.spent || 0,
  }));
}

export async function fetchCoupons(restaurantId) {
  const client = requireClient();
  const { data, error } = await client
    .from('foodcraft_coupons')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('is_active', true);
  if (error) throw error;
  return (data || []).map((c) => ({
    id: c.id,
    code: c.code,
    label: c.label,
    type: c.discount_type,
    value: Number(c.discount_value),
    minTotal: Number(c.min_total || 0),
    active: c.is_active,
    expiresAt: c.expires_at,
    maxUses: c.max_uses,
    usedCount: c.used_count,
  }));
}

/** Staff-only: returns orders when signed in with an active foodcraft_staff membership. */
export async function fetchStaffOrders(restaurantId) {
  const client = requireClient();
  const { data, error } = await client
    .from('foodcraft_orders')
    .select('*, foodcraft_order_items(*)')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((o) => ({
    id: o.order_number,
    dbId: o.id,
    table: o.table_code,
    orderType: o.order_type || (o.table_code === 'Counter Pickup' ? 'counter_pickup' : 'dine_in'),
    pickupToken: o.pickup_token || null,
    status: o.status,
    station: o.station,
    priority: o.priority,
    total: Number(o.total),
    subtotal: Number(o.subtotal),
    discount: Number(o.discount),
    couponCode: o.coupon_code,
    isDemo: o.is_demo,
    createdAt: o.created_at,
    acceptedAt: o.accepted_at || null,
    preparingAt: o.preparing_at || null,
    readyAt: o.ready_at || null,
    servedAt: o.served_at || null,
    collectedAt: o.collected_at || null,
    cancelledAt: o.cancelled_at || null,
    minutesOpen: Math.max(0, Math.round((Date.now() - new Date(o.created_at).getTime()) / 60000)),
    items: (o.foodcraft_order_items || []).map((i) => ({
      name: i.product_name,
      qty: i.quantity,
      notes: i.notes || '',
    })),
  }));
}

export async function updateOrderStatusDb(orderDbId, status) {
  const client = requireClient();
  const { error } = await client
    .from('foodcraft_orders')
    .update({ status })
    .eq('id', orderDbId);
  if (error) throw error;
}

export function subscribeToRestaurantOrders(restaurantId, onChange) {
  if (!isSupabaseConfigured || !supabase || !restaurantId) return () => {};
  const channel = supabase
    .channel(`foodcraft_orders_${restaurantId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'foodcraft_orders',
        filter: `restaurant_id=eq.${restaurantId}`,
      },
      (payload) => onChange(payload)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function rotateQRTokenDb(tableId) {
  const client = requireClient();
  const { data, error } = await client.rpc('foodcraft_rotate_qr_token', {
    p_table_id: tableId,
  });
  if (error) throw error;
  return data;
}

export async function fetchOwnerModulesDb(restaurantId) {
  const client = requireClient();
  const [stockRes, staffRes, subRes] = await Promise.all([
    client.from('foodcraft_stock').select('*').eq('restaurant_id', restaurantId),
    client.from('foodcraft_staff').select('*').eq('restaurant_id', restaurantId),
    client.from('foodcraft_subscriptions').select('*').eq('restaurant_id', restaurantId).maybeSingle(),
  ]);
  return {
    stock: stockRes.error ? null : stockRes.data,
    staff: staffRes.error ? null : staffRes.data,
    subscription: subRes.error ? null : subRes.data,
  };
}

export async function signInStaff(email, password) {
  const client = requireClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOutStaff() {
  const client = requireClient();
  await client.auth.signOut();
}

export async function getCurrentSession() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}
