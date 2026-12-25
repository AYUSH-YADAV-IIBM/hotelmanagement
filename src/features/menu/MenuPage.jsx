import { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { QrCode, Search, ShoppingBag, Info, MapPin } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Badge } from '../../components/ui/Badge';
import { MenuItemCard } from './MenuItemCard';
import { CustomizationModal } from './CustomizationModal';
import { CartDrawer } from './CartDrawer';
import { useTenant } from '../../context/TenantContext';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../utils/format';

export function MenuPage() {
  const { tenant } = useTenant();
  const { products, categories, tables } = useStore();
  const {
    items: cart,
    tableCode,
    setTableCode,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    totalCount,
    totalAmount,
  } = useCart();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const paramTable = searchParams.get('table');

  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);

  const allCategories = useMemo(
    () => [{ id: 'all', name: 'All' }, ...categories],
    [categories]
  );

  useEffect(() => {
    if (paramTable) setTableCode(paramTable);
  }, [paramTable, setTableCode]);

  useEffect(() => {
    const paramCat = searchParams.get('category') || 'all';
    if (paramCat !== activeCategory) setActiveCategory(paramCat);
  }, [searchParams]);

  const handleCategoryChange = (catId) => {
    setActiveCategory(catId);
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('category');
    else next.set('category', catId);
    setSearchParams(next, { replace: true });
  };

  const handleTableChange = (code) => {
    setTableCode(code);
    const next = new URLSearchParams(searchParams);
    next.set('table', code);
    setSearchParams(next, { replace: true });
  };

  const filteredItems = useMemo(() => {
    return products.filter((item) => {
      const matchCat = activeCategory === 'all' || item.categoryId === activeCategory;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, activeCategory, search]);

  return (
    <div className="min-h-screen bg-[#F5EBDD] text-[#292724]">
      <Navbar />

      <div className="border-b border-[#254638]/20 bg-[#EDE0CE] px-4 py-2 text-center text-xs font-medium text-[#542D26]">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 shrink-0" />
          All menu items &amp; prices below are sample demo data.
        </span>
      </div>

      <section className="border-b border-[#292724]/8 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="orange">
                  <QrCode className="h-3.5 w-3.5" />
                  Table: {tableCode}
                </Badge>
                <Badge tone="slate">{tenant.established}</Badge>
              </div>
              <h1 className="mt-2 font-display text-3xl font-extrabold text-[#292724]">
                {tenant.name} Menu
              </h1>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#6C655B]">
                <MapPin className="h-3.5 w-3.5 text-[#254638]" />
                {tenant.shortLocation}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-[#292724]/12 bg-[#F5EBDD] px-3 py-2">
                <QrCode className="h-4 w-4 text-[#254638]" />
                <label htmlFor="table-select" className="text-xs font-semibold text-[#6C655B]">
                  Table:
                </label>
                <select
                  id="table-select"
                  value={tableCode}
                  onChange={(e) => handleTableChange(e.target.value)}
                  className="bg-transparent text-xs font-bold text-[#292724] focus:outline-none cursor-pointer"
                >
                  {tables.map((t) => (
                    <option key={t.id} value={t.code}>{t.code}</option>
                  ))}
                  <option value="Takeaway">Takeaway</option>
                </select>
              </div>

              <Link
                to={`/qr?table=${tableCode}`}
                className="rounded-xl border border-[#292724]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#292724] hover:border-[#254638]"
              >
                QR Order Page
              </Link>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#292724] px-5 py-3 text-sm font-semibold text-[#F5EBDD] shadow-sm transition hover:bg-[#542D26] cursor-pointer"
              >
                <ShoppingBag className="h-4.5 w-4.5 text-[#254638]" />
                <span>
                  {totalCount > 0
                    ? `My Cart (${totalCount}) • ${formatCurrency(totalAmount, 'INR')}`
                    : 'My Cart'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {allCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-[#292724] text-[#F5EBDD]'
                    : 'border border-[#292724]/10 bg-white text-[#6C655B] hover:text-[#292724]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6C655B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="w-full rounded-xl border border-[#292724]/12 bg-white py-2.5 pr-4 pl-10 text-sm text-[#292724] placeholder:text-[#6C655B]/70 focus:border-[#254638] focus:outline-none"
            />
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-[#292724]/20 bg-white/60 p-12 text-center">
            <p className="font-display text-lg font-bold text-[#292724]">No items found</p>
            <p className="mt-1 text-sm text-[#6C655B]">Try another search or category.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <MenuItemCard key={item.id} item={item} onSelect={setSelectedItem} />
            ))}
          </div>
        )}
      </section>

      {totalCount > 0 && (
        <div className="fixed right-4 bottom-4 left-4 z-30 md:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[#292724] px-5 py-4 text-sm font-semibold text-[#F5EBDD] shadow-xl"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4.5 w-4.5 text-[#254638]" />
              My Cart ({totalCount})
            </span>
            <span>{formatCurrency(totalAmount, 'INR')}</span>
          </button>
        </div>
      )}

      <CustomizationModal
        item={selectedItem}
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        onAddToCart={addItem}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        tableCode={tableCode}
        onUpdateQty={updateQuantity}
        onRemoveItem={removeItem}
        onClear={clearCart}
      />

      <Footer />
    </div>
  );
}
