/**
 * Future Supabase table mapping (reference only).
 * DO NOT connect Priyatam Edits Supabase or commit any API keys here.
 * Every tenant-owned table includes `restaurant_id` for strict data isolation.
 */

export const SUPABASE_TABLES = {
  restaurants: { key: 'restaurants', tenantScoped: false, description: 'Separate restaurant details & branding' },
  profiles: { key: 'profiles', tenantScoped: false, description: 'User accounts & roles' },
  categories: { key: 'categories', tenantScoped: true, description: 'Food categories per restaurant' },
  products: { key: 'products', tenantScoped: true, description: 'Menu items, images, prices & options' },
  tables: { key: 'tables', tenantScoped: true, description: 'Dining tables & table numbers' },
  qr_codes: { key: 'qr_codes', tenantScoped: true, description: 'Unique QR links per table' },
  orders: { key: 'orders', tenantScoped: true, description: 'Customer & table orders with status' },
  order_items: { key: 'order_items', tenantScoped: true, description: 'Items, quantities & notes inside an order' },
  payments: { key: 'payments', tenantScoped: true, description: 'Payment records (server-side verified)' },
  staff: { key: 'staff', tenantScoped: true, description: 'Staff members & permissions' },
  stock: { key: 'stock', tenantScoped: true, description: 'Ingredient stock & low-stock alerts' },
  coupons: { key: 'coupons', tenantScoped: true, description: 'Discount codes & special offers' },
  notifications: { key: 'notifications', tenantScoped: true, description: 'WhatsApp & order message queue' },
  subscriptions: { key: 'subscriptions', tenantScoped: true, description: 'Restaurant plans & billing status' },
};
