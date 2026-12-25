import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  NIRMAL_CATEGORIES,
  NIRMAL_MENU_ITEMS,
  NIRMAL_INVENTORY_DEMO,
  TENANTS,
} from '../data/mockData';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './AuthContext';
import {
  fetchRestaurantBySlug,
  fetchMenuByRestaurant,
  fetchTablesAndQRCodes,
  fetchCoupons,
  fetchStaffOrders,
  updateOrderStatusDb,
  subscribeToRestaurantOrders,
  getCurrentSession,
} from '../services/foodcraftDb';

const StoreContext = createContext(null);

const INITIAL_TABLES = ['T-01', 'T-02', 'T-03', 'T-04', 'T-05', 'T-06'].map((code, idx) => ({
  id: `tbl-${idx + 1}`,
  code,
  seats: idx < 4 ? 4 : 6,
  status: idx % 2 === 0 ? 'Available' : 'Busy',
  qrToken: `nirmal-demo-${code.toLowerCase().replace('-', '')}`,
}));

const INITIAL_COUPONS = [
  { id: 'cp-1', code: 'DEMO10', label: '10% off demo order', type: 'percent', value: 10, active: true },
  { id: 'cp-2', code: 'WELCOME50', label: '₹50 off orders above ₹200 (demo)', type: 'flat', value: 50, minTotal: 200, active: true },
];

const INITIAL_STAFF = [
  { id: 'st-1', name: 'Owner Account', role: 'Owner', status: 'Active' },
  { id: 'st-2', name: 'Sweet Counter Staff', role: 'Kitchen', status: 'Active' },
  { id: 'st-3', name: 'Bakery & Fast Food Staff', role: 'Kitchen', status: 'Active' },
  { id: 'st-4', name: 'Counter Staff', role: 'Orders & Tables', status: 'Active' },
];

const INITIAL_ORDERS = [
  {
    id: 'NS-104',
    table: 'T-02',
    status: 'New',
    station: 'Fast Food & Chaat',
    priority: 'rush',
    minutesOpen: 4,
    total: 300,
    isDemo: true,
    items: [
      { name: 'Veg Chowmein / Hakka Noodles', qty: 2, notes: '1× Kids Mild, 1× Medium' },
      { name: 'Crispy Veg Burger', qty: 1, notes: 'Add Cheese Slice' },
    ],
  },
  {
    id: 'NS-105',
    table: 'T-04',
    status: 'Preparing',
    station: 'Sweet Counter',
    priority: 'normal',
    minutesOpen: 7,
    total: 400,
    isDemo: true,
    items: [
      { name: 'Gulab Jamun', qty: 2, notes: 'Served Warm' },
      { name: 'Kaju Katli', qty: 1, notes: '250g Box' },
    ],
  },
  {
    id: 'NS-103',
    table: 'T-05',
    status: 'Ready',
    station: 'Bakery & Oven',
    priority: 'normal',
    minutesOpen: 11,
    total: 170,
    isDemo: true,
    items: [
      { name: 'Cream Pastry Slice', qty: 2, notes: '1× Chocolate, 1× Pineapple' },
      { name: 'Veg Puff Patties', qty: 2, notes: 'Warm with Ketchup' },
    ],
  },
  {
    id: 'NS-102',
    table: 'T-01',
    status: 'Completed',
    station: 'Namkeen Packing',
    priority: 'normal',
    minutesOpen: 18,
    total: 90,
    isDemo: true,
    items: [{ name: 'Classic Mixture Namkeen', qty: 1, notes: '250g Pouch · Chatpata' }],
  },
];

const INITIAL_WHATSAPP = {
  connected: false,
  businessPhone: '',
  templates: {
    orderConfirm: 'Hello! Your demo order {{order_id}} for Table {{table}} has been received.',
    orderReady: 'Good news! Your order {{order_id}} is ready to serve.',
    deliveryUpdate: 'Update for order {{order_id}}: status is now {{status}}.',
  },
};

export function StoreProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [restaurantId, setRestaurantId] = useState(null);
  const [dataSource, setDataSource] = useState('demo'); // 'supabase' | 'demo'
  const [ordersSource, setOrdersSource] = useState('demo'); // 'supabase' | 'demo'
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [dbError, setDbError] = useState(null);

  const [products, setProducts] = useState(NIRMAL_MENU_ITEMS);
  const [categories, setCategories] = useState(NIRMAL_CATEGORIES.filter((c) => c.id !== 'all'));
  const [tables, setTables] = useState(INITIAL_TABLES);
  const [coupons, setCoupons] = useState(INITIAL_COUPONS);
  const [stock, setStock] = useState(
    NIRMAL_INVENTORY_DEMO.map((s, idx) => ({ id: `stk-${idx + 1}`, qty: 'Demo', ...s }))
  );
  const [staff, setStaff] = useState(INITIAL_STAFF);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [restaurants, setRestaurants] = useState(TENANTS);
  const [whatsapp, setWhatsapp] = useState(INITIAL_WHATSAPP);
  const [websiteDesign, setWebsiteDesign] = useState({
    primaryColor: '#254638',
    accentColor: '#C87932',
    backgroundColor: '#F5EBDD',
    welcomeNote: 'Fresh sweets, namkeen, bakery items, fast food & drinks for family and kids.',
  });

  const loadFromSupabase = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setDbError(null);
    try {
      const rest = await fetchRestaurantBySlug('nirmal-sweets-namkeen');
      if (!rest) {
        setDataSource('demo');
        setLoading(false);
        return;
      }
      setRestaurantId(rest.id);

      const [menuData, tablesData, couponsData] = await Promise.all([
        fetchMenuByRestaurant(rest.id),
        fetchTablesAndQRCodes(rest.id),
        fetchCoupons(rest.id),
      ]);

      if (menuData.categories.length > 0) setCategories(menuData.categories);
      if (menuData.products.length > 0) setProducts(menuData.products);
      if (tablesData.length > 0) setTables(tablesData);
      if (couponsData.length > 0) setCoupons(couponsData);
      setDataSource('supabase');

      // Load orders from Supabase only when signed in as staff (RLS enforced).
      // Clear authenticated orders immediately when signed out.
      const session = await getCurrentSession();
      if (session) {
        const liveOrders = await fetchStaffOrders(rest.id);
        setOrders(liveOrders);
        setOrdersSource('supabase');
      } else {
        setOrders([]);
        setOrdersSource('demo');
      }
    } catch (err) {
      setDbError(err?.message || 'Could not load live data from Supabase. Showing demo data.');
      setDataSource('demo');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    loadFromSupabase();
  }, [loadFromSupabase, authLoading, user?.id]);

  // Immediately clear any previous staff member's orders on logout
  useEffect(() => {
    if (authLoading) return;
    if (!user && isSupabaseConfigured) {
      setOrders([]);
      setOrdersSource('demo');
    }
  }, [user, authLoading]);

  // Realtime subscription for staff kitchen/owner orders (auto-unsubscribes on logout or user change)
  useEffect(() => {
    if (!restaurantId || !user?.id || ordersSource !== 'supabase') return undefined;
    const unsubscribe = subscribeToRestaurantOrders(restaurantId, async () => {
      try {
        const refreshed = await fetchStaffOrders(restaurantId);
        setOrders(refreshed);
      } catch {
        // Keep current orders if refresh fails
      }
    });
    return unsubscribe;
  }, [restaurantId, user?.id, ordersSource]);

  // Products CRUD (local demo state unless wired to authenticated staff write)
  const addProduct = (product) => {
    setProducts((prev) => [
      {
        id: `prod-${Date.now()}`,
        tenantSlug: 'nirmal-sweets-namkeen',
        prepMinutes: 10,
        dietary: ['Veg', 'Demo'],
        isDemo: true,
        modifierGroups: [],
        image: '/images/thali-hero.jpg',
        ...product,
      },
      ...prev,
    ]);
  };

  const updateProduct = (id, patch) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const deleteProduct = (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const addCategory = (name) => {
    const clean = name.trim();
    if (!clean) return;
    const id = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (categories.some((c) => c.id === id)) return;
    setCategories((prev) => [...prev, { id, name: clean }]);
  };

  const deleteCategory = (id) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const addTable = (code, seats = 4) => {
    const clean = code.trim().toUpperCase();
    if (!clean || tables.some((t) => t.code === clean)) return;
    setTables((prev) => [
      ...prev,
      { id: `tbl-${Date.now()}`, code: clean, seats: Number(seats) || 4, status: 'Available' },
    ]);
  };

  const deleteTable = (id) => {
    setTables((prev) => prev.filter((t) => t.id !== id));
  };

  const addCoupon = (coupon) => {
    setCoupons((prev) => [{ id: `cp-${Date.now()}`, active: true, ...coupon }, ...prev]);
  };

  const toggleCoupon = (id) => {
    setCoupons((prev) => prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
  };

  const deleteCoupon = (id) => {
    setCoupons((prev) => prev.filter((c) => c.id !== id));
  };

  const placeDemoOrder = ({
    table,
    cartItems,
    total,
    orderNumber,
    status = 'New',
    serverOrderId,
    orderType = 'dine_in',
    pickupToken = null,
    trackingToken = null,
    subtotal,
    discount = 0,
  }) => {
    const nextNum = 106 + orders.length;
    const newOrder = {
      id: orderNumber || `NS-${nextNum}`,
      dbId: serverOrderId || null,
      table: orderType === 'pickup' || orderType === 'counter_pickup' ? 'Counter Pickup' : table || 'T-01',
      orderType,
      pickupToken,
      trackingToken,
      status,
      station: cartItems[0]?.item?.station || 'Fast Food & Chaat',
      priority: 'normal',
      minutesOpen: 0,
      subtotal: subtotal ?? total,
      discount,
      total,
      createdAt: new Date().toISOString(),
      isDemo: !serverOrderId,
      items: cartItems.map((entry) => ({
        item: entry.item,
        name: entry.item.name,
        qty: entry.quantity,
        quantity: entry.quantity,
        unitPrice: entry.item.price,
        total: entry.total,
        notes: [(entry.options || []).map((o) => o.name).join(', '), entry.note].filter(Boolean).join(' · '),
      })),
    };
    setOrders((prev) => [newOrder, ...prev]);
    return newOrder;
  };

  const setOrderStatus = async (orderId, nextStatus) => {
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
    if (ordersSource === 'supabase' && target?.dbId) {
      try {
        await updateOrderStatusDb(target.dbId, nextStatus);
      } catch (err) {
        setDbError(err?.message || 'Could not update order status in Supabase.');
        if (target) {
          setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: target.status } : o)));
        }
      }
    }
  };

  const addStockItem = (item) => {
    setStock((prev) => [{ id: `stk-${Date.now()}`, ...item }, ...prev]);
  };

  const updateStockItem = (id, patch) => {
    setStock((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addStaff = (member) => {
    setStaff((prev) => [...prev, { id: `st-${Date.now()}`, status: 'Active', ...member }]);
  };

  const removeStaff = (id) => {
    setStaff((prev) => prev.filter((s) => s.id !== id));
  };

  const addRestaurant = (rest) => {
    const slug = rest.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setRestaurants((prev) => [
      {
        id: `ten-${Date.now()}`,
        slug,
        established: 'New Demo',
        shortLocation: rest.location,
        currency: 'INR',
        plan: rest.plan || 'Starter',
        status: 'Demo',
        tables: Number(rest.tables) || 8,
        mrr: 0,
        ordersToday: 0,
        isDemoTenant: true,
        ...rest,
      },
      ...prev,
    ]);
  };

  return (
    <StoreContext.Provider
      value={{
        restaurantId,
        dataSource,
        ordersSource,
        loading,
        dbError,
        reloadFromSupabase: loadFromSupabase,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        categories,
        addCategory,
        deleteCategory,
        tables,
        addTable,
        deleteTable,
        coupons,
        addCoupon,
        toggleCoupon,
        deleteCoupon,
        stock,
        addStockItem,
        updateStockItem,
        staff,
        addStaff,
        removeStaff,
        orders,
        placeDemoOrder,
        setOrderStatus,
        restaurants,
        addRestaurant,
        whatsapp,
        setWhatsapp,
        websiteDesign,
        setWebsiteDesign,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
