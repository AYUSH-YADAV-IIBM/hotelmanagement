import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  Download,
  Info,
  RotateCcw,
  Search,
  ArrowRight,
  XCircle,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../context/StoreContext';
import { useCart } from '../../context/CartContext';
import { useTenant } from '../../context/TenantContext';
import { downloadDigitalBill } from '../../utils/digitalInvoice';
import { formatCurrency, formatMinutesAgo } from '../../utils/format';

const SECTION_TABS = [
  { id: 'active', label: 'Active Orders' },
  { id: 'completed', label: 'Completed Orders' },
  { id: 'cancelled', label: 'Cancelled Orders' },
];

export function OrdersPage() {
  const navigate = useNavigate();
  const { orders, products } = useStore();
  const { addItem } = useCart();
  const { tenant } = useTenant();

  const [tab, setTab] = useState('active');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      const isCompleted =
        order.status === 'Completed' || order.status === 'Served' || order.status === 'Collected';
      const isCancelled = order.status === 'Cancelled';
      const matchesTab =
        tab === 'active'
          ? !isCompleted && !isCancelled
          : tab === 'completed'
          ? isCompleted
          : isCancelled;

      if (!matchesTab) return false;
      if (!q) return true;
      const itemsText = (order.items || []).map((i) => i.name).join(' ').toLowerCase();
      return (
        String(order.id).toLowerCase().includes(q) ||
        String(order.table || '').toLowerCase().includes(q) ||
        itemsText.includes(q)
      );
    });
  }, [orders, tab, search]);

  const handleReorder = (order) => {
    (order.items || []).forEach((line) => {
      const product = line.item || products.find((p) => p.name === line.name);
      if (product) {
        addItem({
          item: product,
          quantity: line.qty || line.quantity || 1,
          options: [],
          note: '',
        });
      }
    });
    navigate('/cart');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5EBDD] text-[#292724]">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="green">Dine In &amp; Counter Pickup</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-[#292724]">
              My Orders
            </h1>
            <p className="mt-1 text-sm text-[#6C655B]">
              View your active, completed, and cancelled orders from this session.
            </p>
          </div>
          <Link to="/menu">
            <Button variant="primary" size="sm">Browse Menu</Button>
          </Link>
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-2xl border border-[#542D26]/10 bg-[#EDE0CE] p-4 text-xs text-[#542D26]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Dine In &amp; Counter Pickup Only — No Home Delivery. Only orders authorized in this session are displayed here; customer phone numbers and emails are never exposed publicly.
          </span>
        </div>

        {/* Search & Section Tabs */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {SECTION_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#254638] text-[#F5EBDD]'
                    : 'border border-[#292724]/12 bg-white text-[#6C655B] hover:text-[#292724]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C655B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order or item..."
              className="w-full rounded-full border border-[#542D26]/15 bg-white py-2 pr-3 pl-9 text-xs text-[#292724] focus:border-[#254638] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {filtered.length === 0 ? (
            <Card className="p-10 text-center text-sm text-[#6C655B]">
              No {tab} orders found.
            </Card>
          ) : (
            filtered.map((order) => {
              const isPickup =
                order.orderType === 'pickup' || order.table === 'Counter Pickup';
              return (
                <Card key={order.id} className="p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold text-[#292724]">
                          Order {order.id}
                        </span>
                        <Badge tone="slate">
                          {isPickup ? 'Counter Pickup' : `Table ${order.table}`}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-xs text-[#6C655B]">
                          <Clock className="h-3.5 w-3.5" />
                          {formatMinutesAgo(order.minutesOpen)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#6C655B]">
                        {(order.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <Badge
                        tone={
                          order.status === 'Cancelled'
                            ? 'rose'
                            : order.status === 'New' || order.status === 'Accepted'
                            ? 'orange'
                            : order.status === 'Preparing'
                            ? 'amber'
                            : order.status === 'Ready'
                            ? 'navy'
                            : 'emerald'
                        }
                      >
                        {(order.status === 'Completed' || order.status === 'Served' || order.status === 'Collected') && (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {order.status === 'Cancelled' && <XCircle className="h-3.5 w-3.5" />}
                        {order.status}
                      </Badge>
                      <span className="font-display text-base font-bold text-[#C87932]">
                        {formatCurrency(order.total, 'INR')}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#542D26]/10 pt-3">
                    <Link
                      to={`/track-order/${encodeURIComponent(order.id)}`}
                      state={{
                        order: {
                          orderNumber: order.id,
                          orderType: isPickup ? 'pickup' : 'dine_in',
                          tableCode: order.table,
                          status: order.status,
                          total: order.total,
                          items: order.items,
                        },
                      }}
                    >
                      <Button variant="primary" size="sm">
                        Track My Order
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadDigitalBill({
                          restaurantName: tenant.name,
                          restaurantAddress: tenant.editableInfo.address,
                          orderNumber: order.id,
                          tableCode: isPickup ? 'Counter Pickup' : order.table,
                          createdAt: order.createdAt || new Date().toISOString(),
                          items: order.items || [],
                          subtotal: order.subtotal ?? order.total,
                          discount: order.discount ?? 0,
                          total: order.total,
                          isDemo: order.isDemo !== false,
                        })
                      }
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Invoice
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleReorder(order)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reorder
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
