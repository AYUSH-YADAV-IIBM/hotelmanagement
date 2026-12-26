import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  QrCode,
  ChefHat,
  Boxes,
  Users,
  BarChart3,
  MessageSquare,
  Palette,
  Settings,
  KeyRound,
  ShoppingBag,
  Clock,
  Check,
  RotateCcw,
  Plus,
  Trash2,
  Pencil,
  Upload,
  AlertCircle,
  Download,
  Search,
  Loader2,
} from 'lucide-react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useTenant } from '../../context/TenantContext';
import { useStore } from '../../context/StoreContext';
import { fetchCustomersWithStats } from '../../services/foodcraftDb';
import { isSupabaseConfigured } from '../../lib/supabase';
import { QRTableCard } from './QRTableCard';
import { AccountSettingsPanel } from '../../components/auth/AccountSettingsPanel';
import { formatCurrency, formatMinutesAgo } from '../../utils/format';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'menu', label: 'Menu & Prices', icon: UtensilsCrossed },
  { id: 'tables', label: 'QR Tables', icon: QrCode },
  { id: 'kitchen', label: 'Kitchen', icon: ChefHat },
  { id: 'stock', label: 'Stock', icon: Boxes },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'staff', label: 'Staff', icon: Users },
  { id: 'sales', label: 'Sales', icon: BarChart3 },
  { id: 'whatsapp', label: 'WhatsApp Messages', icon: MessageSquare },
  { id: 'design', label: 'Website Design', icon: Palette },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'account', label: 'Account & Password', icon: KeyRound },
];

export function OwnerDashboard() {
  const { tenant, updateEditableInfo, resetEditableInfo } = useTenant();
  const {
    restaurantId,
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
    setOrderStatus,
    whatsapp,
    setWhatsapp,
    websiteDesign,
    setWebsiteDesign,
  } = useStore();

  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview');
  const [form, setForm] = useState(tenant.editableInfo);
  const [savedBanner, setSavedBanner] = useState(false);

  // Live CRM Customers state (Owner/Manager RLS)
  const [crmCustomers, setCrmCustomers] = useState([]);
  const [crmLoading, setCrmLoading] = useState(false);
  const [crmError, setCrmError] = useState('');
  const [crmQuery, setCrmQuery] = useState('');

  useEffect(() => {
    if (activeTab !== 'customers' || !isSupabaseConfigured || !restaurantId) return;
    let cancelled = false;
    setCrmLoading(true);
    setCrmError('');
    fetchCustomersWithStats(restaurantId)
      .then((rows) => {
        if (!cancelled) setCrmCustomers(rows);
      })
      .catch((err) => {
        if (!cancelled) setCrmError(err?.message || 'Could not load customer records.');
      })
      .finally(() => {
        if (!cancelled) setCrmLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, restaurantId]);

  const filteredCustomers = crmCustomers.filter((c) => {
    const q = crmQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  const handleExportCustomersCsv = () => {
    if (filteredCustomers.length === 0) return;
    const header = ['Name', 'Phone', 'Email', 'Orders', 'Total Spent (INR)', 'Marketing Consent', 'Last Order'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredCustomers.map((c) => [
      esc(c.fullName),
      esc(c.phone),
      esc(c.email),
      c.totalOrders,
      c.totalSpent,
      c.marketingConsent ? 'Yes' : 'No',
      esc(c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleString('en-IN') : ''),
    ].join(','));
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `customers-${tenant.slug}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Menu form state
  const [editingId, setEditingId] = useState(null);
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCat, setProdCat] = useState('sweets');
  const [prodUnit, setProdUnit] = useState('1 plate (demo)');
  const [prodImage, setProdImage] = useState('/images/nirmal/food-showcase.jpg');
  const [newCatName, setNewCatName] = useState('');

  // Table / Stock / Staff / Coupon forms
  const [newTableCode, setNewTableCode] = useState('');
  const [newTableSeats, setNewTableSeats] = useState(4);
  const [newStockName, setNewStockName] = useState('');
  const [newStockQty, setNewStockQty] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('Kitchen');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponLabel, setNewCouponLabel] = useState('');
  const [newCouponValue, setNewCouponValue] = useState(10);

  useEffect(() => {
    setForm(tenant.editableInfo);
  }, [tenant.editableInfo]);

  const handleSaveSettings = (e) => {
    e.preventDefault();
    updateEditableInfo(form);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const [uploadError, setUploadError] = useState('');

  const handleImageUpload = (e) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
    const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
    if (!ALLOWED_TYPES.includes(file.type)) {
      setUploadError('Only JPG, PNG, or WebP images are allowed.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadError('Image must be 2 MB or smaller.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setProdImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    if (!prodName.trim() || !prodPrice) return;
    const payload = {
      name: prodName.trim(),
      price: Number(prodPrice),
      categoryId: prodCat,
      unitLabel: prodUnit.trim() || 'demo',
      image: prodImage,
      station:
        prodCat === 'sweets'
          ? 'Sweet Counter'
          : prodCat === 'namkeen'
          ? 'Namkeen Packing'
          : prodCat === 'bakery'
          ? 'Bakery & Oven'
          : prodCat === 'drinks'
          ? 'Drinks Counter'
          : 'Fast Food & Chaat',
    };
    if (editingId) {
      updateProduct(editingId, payload);
      setEditingId(null);
    } else {
      addProduct(payload);
    }
    setProdName('');
    setProdPrice('');
    setProdUnit('1 plate (demo)');
    setProdImage('/images/nirmal/food-showcase.jpg');
  };

  const startEditProduct = (p) => {
    setEditingId(p.id);
    setProdName(p.name);
    setProdPrice(String(p.price));
    setProdCat(p.categoryId);
    setProdUnit(p.unitLabel || '');
    setProdImage(p.image);
  };

  const demoSalesTotal = orders.reduce((sum, o) => sum + o.total, 0);

  return (
    <DashboardShell
      roleLabel="Shop Dashboard"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerRight={<Badge tone="orange">Demo Mode</Badge>}
    >
      <div className="space-y-6">
        {/* 1. OVERVIEW */}
        {activeTab === 'overview' && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Orders" value={orders.length} trend="Sample demo orders" icon={ShoppingBag} tone="orange" />
              <StatCard label="QR Tables" value={tables.length} trend="Downloadable QR codes" icon={QrCode} tone="navy" />
              <StatCard label="Menu Items" value={products.length} trend={`${categories.length} categories`} icon={UtensilsCrossed} tone="emerald" />
              <StatCard label="Demo Sales" value={formatCurrency(demoSalesTotal, 'INR')} trend="Not real money" icon={BarChart3} tone="navy" />
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="p-6 lg:col-span-8">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#292724]">Latest Orders (Demo)</h2>
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('orders')}>See All</Button>
                </div>
                <div className="mt-4 divide-y divide-[#292724]/6">
                  {orders.slice(0, 4).map((o) => (
                    <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="text-sm font-bold text-[#292724]">{o.id} • Table {o.table}</p>
                        <p className="text-xs text-[#6C655B]">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={o.status === 'Completed' ? 'emerald' : o.status === 'Ready' ? 'navy' : 'orange'}>{o.status}</Badge>
                        <span className="text-sm font-bold text-[#292724]">{formatCurrency(o.total, 'INR')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-6 lg:col-span-4">
                <h2 className="font-display text-base font-bold text-[#292724]">Quick Actions</h2>
                <div className="mt-4 flex flex-col gap-2">
                  <Button variant="accent" size="sm" onClick={() => setActiveTab('menu')}>Add Food Item</Button>
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('tables')}>Manage QR Tables</Button>
                  <Link to="/kitchen"><Button variant="primary" size="sm" className="w-full">Open Kitchen Screen</Button></Link>
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('whatsapp')}>WhatsApp Setup</Button>
                </div>
              </Card>
            </div>
          </>
        )}

        {/* 2. ORDERS */}
        {activeTab === 'orders' && (
          <Card className="overflow-hidden">
            <div className="border-b border-[#292724]/8 px-6 py-4">
              <h2 className="font-display text-base font-bold text-[#292724]">Incoming Orders (Demo)</h2>
              <p className="text-xs text-[#6C655B]">Changing status here also updates My Orders and Kitchen Screen.</p>
            </div>
            <div className="divide-y divide-[#292724]/6">
              {orders.map((order) => (
                <div key={order.id} className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-[#292724]">{order.id}</span>
                      <Badge tone="slate">Table {order.table}</Badge>
                      <span className="text-xs text-[#6C655B]">{formatMinutesAgo(order.minutesOpen)}</span>
                    </div>
                    <p className="mt-1 text-sm text-[#6C655B]">
                      {order.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-2 text-sm font-bold text-[#292724]">{formatCurrency(order.total, 'INR')}</span>
                    <select
                      value={order.status}
                      onChange={(e) => setOrderStatus(order.id, e.target.value)}
                      className="rounded-lg border border-[#292724]/15 bg-[#F5EBDD] px-2.5 py-1.5 text-xs font-semibold text-[#292724] cursor-pointer"
                    >
                      <option value="New">New</option>
                      <option value="Preparing">Preparing</option>
                      <option value="Ready">Ready</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 3. MENU & PRICES */}
        {activeTab === 'menu' && (
          <div className="space-y-6">
            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-[#292724]">
                {editingId ? 'Edit Food Item' : 'Add Food Item'}
              </h2>
              <form onSubmit={handleSaveProduct} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  type="text"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Item name"
                  className="rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm focus:border-[#254638] focus:outline-none"
                />
                <input
                  type="number"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  placeholder="Demo price (₹)"
                  className="rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm focus:border-[#254638] focus:outline-none"
                />
                <select
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value)}
                  className="rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
                >
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input
                  type="text"
                  value={prodUnit}
                  onChange={(e) => setProdUnit(e.target.value)}
                  placeholder="Unit (e.g. 250g)"
                  className="rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#292724]/25 bg-white px-3 py-2 text-xs font-semibold text-[#292724] hover:border-[#254638]">
                  <Upload className="h-3.5 w-3.5" />
                  Upload Photo
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} className="hidden" />
                </label>
                {uploadError && (
                  <p className="text-xs font-medium text-[#991B1B] sm:col-span-2 lg:col-span-5">
                    {uploadError}
                  </p>
                )}
                <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
                  <Button type="submit" variant="accent" size="sm">
                    <Plus className="h-4 w-4" />
                    {editingId ? 'Save Changes' : 'Add Item'}
                  </Button>
                  {editingId && (
                    <Button type="button" variant="outline" size="sm" onClick={() => { setEditingId(null); setProdName(''); setProdPrice(''); }}>
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            </Card>

            <Card className="p-6">
              <h3 className="font-display text-sm font-bold text-[#292724]">Manage Categories</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EBDD] border border-[#292724]/10 px-3 py-1 text-xs font-semibold text-[#292724]">
                    {c.name}
                    <button type="button" onClick={() => deleteCategory(c.id)} className="text-[#6C655B] hover:text-rose-600 cursor-pointer">×</button>
                  </span>
                ))}
              </div>
              <div className="mt-3 flex gap-2 max-w-xs">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New category"
                  className="flex-1 rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-1.5 text-xs"
                />
                <Button size="sm" variant="outline" onClick={() => { addCategory(newCatName); setNewCatName(''); }}>Add</Button>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="divide-y divide-[#292724]/6">
                {products.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
                    <div>
                      <p className="text-sm font-semibold text-[#292724]">{item.name}</p>
                      <p className="text-xs text-[#6C655B]">{item.categoryId} • {item.unitLabel}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-[#254638]">{formatCurrency(item.price, 'INR')}</span>
                      <button type="button" onClick={() => startEditProduct(item)} className="text-[#6C655B] hover:text-[#292724] cursor-pointer" aria-label="Edit item">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => deleteProduct(item.id)} className="text-[#6C655B] hover:text-rose-600 cursor-pointer" aria-label="Delete item">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* 4. QR TABLES */}
        {activeTab === 'tables' && (
          <div className="space-y-6">
            <Card className="flex flex-wrap items-end gap-3 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6C655B]">Table Number</label>
                <input
                  type="text"
                  value={newTableCode}
                  onChange={(e) => setNewTableCode(e.target.value)}
                  placeholder="e.g. T-07"
                  className="rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6C655B]">Seats</label>
                <input
                  type="number"
                  value={newTableSeats}
                  onChange={(e) => setNewTableSeats(e.target.value)}
                  className="w-24 rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
                />
              </div>
              <Button variant="accent" size="sm" onClick={() => { addTable(newTableCode, newTableSeats); setNewTableCode(''); }}>
                <Plus className="h-4 w-4" />
                Add Table &amp; QR
              </Button>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tables.map((table) => (
                <QRTableCard key={table.id} table={table} onDelete={deleteTable} />
              ))}
            </div>
          </div>
        )}

        {/* 5. KITCHEN */}
        {activeTab === 'kitchen' && (
          <Card className="p-8 text-center">
            <ChefHat className="mx-auto h-10 w-10 text-[#254638]" />
            <h2 className="mt-3 font-display text-xl font-bold text-[#292724]">Kitchen Display Screen</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#6C655B]">
              {orders.filter((o) => o.status !== 'Completed').length} active orders waiting across counters.
            </p>
            <Link to="/kitchen" className="mt-5 inline-block">
              <Button variant="accent">Open Full Kitchen Screen</Button>
            </Link>
          </Card>
        )}

        {/* 6. STOCK */}
        {activeTab === 'stock' && (
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold text-[#292724]">Stock List (Demo)</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <input
                type="text"
                value={newStockName}
                onChange={(e) => setNewStockName(e.target.value)}
                placeholder="Item name (e.g. Milk)"
                className="rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={newStockQty}
                onChange={(e) => setNewStockQty(e.target.value)}
                placeholder="Quantity"
                className="w-32 rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
              />
              <Button variant="accent" size="sm" onClick={() => {
                if (!newStockName.trim()) return;
                addStockItem({ name: newStockName.trim(), stock: newStockQty || 'Demo', level: 'Healthy' });
                setNewStockName(''); setNewStockQty('');
              }}>Add Stock</Button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {stock.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl border border-[#292724]/10 bg-[#F5EBDD] p-4">
                  <div>
                    <p className="font-semibold text-[#292724]">{s.name}</p>
                    <p className="text-xs text-[#6C655B]">{s.stock}</p>
                  </div>
                  <select
                    value={s.level}
                    onChange={(e) => updateStockItem(s.id, { level: e.target.value })}
                    className="rounded-lg border border-[#292724]/12 bg-white px-2 py-1 text-xs font-semibold"
                  >
                    <option value="Healthy">Healthy</option>
                    <option value="Low">Low</option>
                    <option value="Out">Out</option>
                  </select>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 6B. CUSTOMERS / CRM (Live Supabase RLS — Owner/Manager & Super Admin ONLY) */}
        {activeTab === 'customers' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Total Customers" value={crmCustomers.length} trend="Scoped to this restaurant" icon={Users} tone="green" />
              <StatCard
                label="New Customers"
                value={crmCustomers.filter((c) => c.totalOrders <= 1).length}
                trend="First order"
                icon={Users}
                tone="saffron"
              />
              <StatCard
                label="Returning"
                value={crmCustomers.filter((c) => c.totalOrders > 1).length}
                trend="2+ orders"
                icon={Users}
                tone="navy"
              />
            </div>

            <Card className="overflow-hidden">
              <div className="flex flex-col justify-between gap-3 border-b border-[#292724]/8 px-6 py-4 sm:flex-row sm:items-center">
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C655B]" />
                  <input
                    type="search"
                    value={crmQuery}
                    onChange={(e) => setCrmQuery(e.target.value)}
                    placeholder="Search name, phone, email..."
                    className="w-full rounded-lg border border-[#292724]/15 bg-[#F5EBDD] py-2 pr-3 pl-9 text-sm text-[#292724] focus:border-[#254638] focus:outline-none"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCustomersCsv}
                  disabled={filteredCustomers.length === 0}
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              </div>

              {crmLoading ? (
                <div className="flex items-center justify-center gap-2 p-10 text-sm text-[#6C655B]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#254638]" />
                  Loading customer records...
                </div>
              ) : crmError ? (
                <div className="p-8 text-center text-sm text-[#991B1B]">{crmError}</div>
              ) : filteredCustomers.length === 0 ? (
                <div className="p-10 text-center">
                  <Users className="mx-auto h-8 w-8 text-[#254638]" />
                  <p className="mt-3 font-display text-lg font-semibold text-[#292724]">
                    No customer records yet
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-xs text-[#6C655B]">
                    Verified customer records appear automatically when guests place orders through QR Table Ordering.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5EBDD] text-xs font-semibold uppercase tracking-wider text-[#6C655B]">
                      <tr>
                        <th className="px-6 py-3">Customer</th>
                        <th className="px-6 py-3">Contact</th>
                        <th className="px-6 py-3">Orders</th>
                        <th className="px-6 py-3">Total Spent</th>
                        <th className="px-6 py-3">Marketing</th>
                        <th className="px-6 py-3">Last Order</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#292724]/6">
                      {filteredCustomers.map((c) => (
                        <tr key={c.id} className="hover:bg-[#F5EBDD]/50">
                          <td className="px-6 py-3.5 font-semibold text-[#292724]">{c.fullName}</td>
                          <td className="px-6 py-3.5 text-xs text-[#6C655B]">
                            <div>{c.phone}</div>
                            <div>{c.email}</div>
                          </td>
                          <td className="px-6 py-3.5 font-medium text-[#292724]">{c.totalOrders}</td>
                          <td className="px-6 py-3.5 font-semibold text-[#C87932]">
                            {formatCurrency(c.totalSpent, 'INR')}
                          </td>
                          <td className="px-6 py-3.5">
                            <Badge tone={c.marketingConsent ? 'green' : 'slate'}>
                              {c.marketingConsent ? 'Opted In' : 'No'}
                            </Badge>
                          </td>
                          <td className="px-6 py-3.5 text-xs text-[#6C655B]">
                            {c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString('en-IN') : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* 7. STAFF */}
        {activeTab === 'staff' && (
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold text-[#292724]">Staff List (Demo)</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <input
                type="text"
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                placeholder="Staff name"
                className="rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
              />
              <select
                value={newStaffRole}
                onChange={(e) => setNewStaffRole(e.target.value)}
                className="rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
              >
                <option value="Owner">Owner</option>
                <option value="Kitchen">Kitchen</option>
                <option value="Orders & Tables">Orders &amp; Tables</option>
                <option value="Cashier">Cashier</option>
              </select>
              <Button variant="accent" size="sm" onClick={() => {
                if (!newStaffName.trim()) return;
                addStaff({ name: newStaffName.trim(), role: newStaffRole });
                setNewStaffName('');
              }}>Add Staff</Button>
            </div>
            <div className="mt-5 divide-y divide-[#292724]/8">
              {staff.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#292724]">{m.name}</p>
                    <p className="text-xs text-[#6C655B]">{m.role}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="emerald">{m.status}</Badge>
                    <button type="button" onClick={() => removeStaff(m.id)} className="text-[#6C655B] hover:text-rose-600 cursor-pointer">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 8. SALES */}
        {activeTab === 'sales' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Daily Demo Sales" value={formatCurrency(demoSalesTotal, 'INR')} trend={`${orders.length} demo orders`} icon={BarChart3} tone="orange" />
              <StatCard label="Monthly Demo Estimate" value={formatCurrency(demoSalesTotal * 30, 'INR')} trend="Sample preview only" icon={Clock} tone="navy" />
              <StatCard label="Completed Orders" value={orders.filter((o) => o.status === 'Completed').length} trend="From Kitchen screen" icon={Check} tone="emerald" />
            </div>
            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-[#292724]">Daily Demo Sales Bars</h2>
              <p className="text-xs text-[#6C655B]">Placeholder preview bars until real database reports are connected.</p>
              <div className="mt-6 flex h-40 items-end gap-3">
                {[35, 55, 42, 70, 62, 85, 50].map((pct, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                    <div className="w-full rounded-t-lg bg-[#254638]/85" style={{ height: `${pct}%` }} />
                    <span className="text-[10px] font-semibold text-[#6C655B]">D{i + 1}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* 9. WHATSAPP MESSAGES */}
        {activeTab === 'whatsapp' && (
          <div className="space-y-6">
            <Card className="border-amber-500/30 bg-amber-50/70 p-5">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base font-bold text-[#292724]">WhatsApp Status</h2>
                    <Badge tone="amber">Not Connected</Badge>
                  </div>
                  <p className="mt-1 text-sm text-[#6C655B]">
                    Live WhatsApp messaging is NOT connected yet. Save your business phone and message templates now; real sending requires backend WhatsApp setup later.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6C655B]">
                  Business Phone Number
                </label>
                <input
                  type="text"
                  value={whatsapp.businessPhone}
                  onChange={(e) => setWhatsapp({ ...whatsapp, businessPhone: e.target.value })}
                  placeholder="Enter verified WhatsApp number later"
                  className="w-full max-w-sm rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6C655B]">
                  Order Confirmation Message
                </label>
                <textarea
                  rows={2}
                  value={whatsapp.templates.orderConfirm}
                  onChange={(e) => setWhatsapp({ ...whatsapp, templates: { ...whatsapp.templates, orderConfirm: e.target.value } })}
                  className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6C655B]">
                  Order Ready Message
                </label>
                <textarea
                  rows={2}
                  value={whatsapp.templates.orderReady}
                  onChange={(e) => setWhatsapp({ ...whatsapp, templates: { ...whatsapp.templates, orderReady: e.target.value } })}
                  className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6C655B]">
                  Delivery Update Message
                </label>
                <textarea
                  rows={2}
                  value={whatsapp.templates.deliveryUpdate}
                  onChange={(e) => setWhatsapp({ ...whatsapp, templates: { ...whatsapp.templates, deliveryUpdate: e.target.value } })}
                  className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2 text-sm"
                />
              </div>

              <Button variant="primary" size="sm" disabled>
                Connect WhatsApp (Backend Needed)
              </Button>
            </Card>
          </div>
        )}

        {/* 10. WEBSITE DESIGN & COUPONS */}
        {activeTab === 'design' && (
          <div className="space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#292724]">Website Colors &amp; Welcome Text</h2>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6C655B]">Welcome Note (Shown on Home Page)</label>
                <input
                  type="text"
                  value={websiteDesign.welcomeNote}
                  onChange={(e) => setWebsiteDesign({ ...websiteDesign, welcomeNote: e.target.value })}
                  className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { label: 'Background', key: 'backgroundColor' },
                  { label: 'Primary Navy', key: 'primaryColor' },
                  { label: 'Accent Orange', key: 'accentColor' },
                ].map((s) => (
                  <div key={s.key} className="flex items-center gap-3 rounded-xl border border-[#292724]/10 bg-[#F5EBDD] p-3">
                    <input
                      type="color"
                      value={websiteDesign[s.key]}
                      onChange={(e) => setWebsiteDesign({ ...websiteDesign, [s.key]: e.target.value })}
                      className="h-9 w-9 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <div>
                      <p className="text-xs font-bold text-[#292724]">{s.label}</p>
                      <p className="font-mono text-[11px] text-[#6C655B]">{websiteDesign[s.key]}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="font-display text-lg font-bold text-[#292724]">Coupons &amp; Offers (Demo)</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. SAVE15)"
                  className="w-36 rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm uppercase"
                />
                <input
                  type="text"
                  value={newCouponLabel}
                  onChange={(e) => setNewCouponLabel(e.target.value)}
                  placeholder="Offer text"
                  className="flex-1 min-w-[160px] rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  value={newCouponValue}
                  onChange={(e) => setNewCouponValue(e.target.value)}
                  className="w-20 rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3 py-2 text-sm"
                />
                <Button variant="accent" size="sm" onClick={() => {
                  if (!newCouponCode.trim() || !newCouponLabel.trim()) return;
                  addCoupon({ code: newCouponCode.trim(), label: newCouponLabel.trim(), type: 'percent', value: Number(newCouponValue) || 10 });
                  setNewCouponCode(''); setNewCouponLabel('');
                }}>Add Offer</Button>
              </div>
              <div className="mt-4 divide-y divide-[#292724]/8">
                {coupons.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#254638]">{c.code}</span>
                      <p className="text-sm text-[#292724]">{c.label}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => toggleCoupon(c.id)} className="cursor-pointer">
                        <Badge tone={c.active ? 'emerald' : 'slate'}>{c.active ? 'Active' : 'Paused'}</Badge>
                      </button>
                      <button type="button" onClick={() => deleteCoupon(c.id)} className="text-[#6C655B] hover:text-rose-600 cursor-pointer">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* 11. SETTINGS */}
        {activeTab === 'settings' && (
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#292724]">Shop Settings</h2>
                <p className="mt-1 text-sm text-[#6C655B]">
                  Edit your shop address, phone, opening hours, and delivery details. Saved in this browser.
                </p>
              </div>
              {savedBanner && (
                <Badge tone="emerald"><Check className="h-3.5 w-3.5" /> Saved</Badge>
              )}
            </div>

            <form onSubmit={handleSaveSettings} className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6C655B]">Address</label>
                <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm" />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6C655B]">Short Tagline</label>
                <input type="text" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6C655B]">Phone Number</label>
                <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Add verified phone" className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6C655B]">Opening Hours</label>
                <input type="text" value={form.operatingHours} onChange={(e) => setForm({ ...form, operatingHours: e.target.value })} placeholder="Add verified opening hours" className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6C655B]">Ordering Mode</label>
                <select value={form.deliveryStatus} onChange={(e) => setForm({ ...form, deliveryStatus: e.target.value })} className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm">
                  <option value="Dine In & Counter Pickup Only — No Home Delivery.">Dine In &amp; Counter Pickup Only (No Home Delivery)</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-3 md:col-span-2 pt-2">
                <Button type="submit" variant="accent"><Check className="h-4 w-4" /> Save Settings</Button>
                <Button type="button" variant="outline" onClick={resetEditableInfo}><RotateCcw className="h-4 w-4" /> Reset</Button>
              </div>
            </form>
          </Card>
        )}

        {activeTab === 'account' && (
          <AccountSettingsPanel roleLabel="Restaurant Owner" />
        )}
      </div>
    </DashboardShell>
  );
}
