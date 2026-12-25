import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  QrCode,
  Plus,
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Tag,
  Download,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { CustomizationModal } from '../menu/CustomizationModal';
import {
  CustomerDetailsForm,
  loadSavedCustomerDetails,
} from '../../components/order/CustomerDetailsForm';
import { validateCustomerDetails } from '../../utils/customerValidation';
import { downloadDigitalBill } from '../../utils/digitalInvoice';
import { useStore } from '../../context/StoreContext';
import { useCart } from '../../context/CartContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import {
  resolveQRSession,
  fetchMenuByRestaurant,
  placeOrderV2ViaRpc,
} from '../../services/foodcraftDb';
import { formatCurrency } from '../../utils/format';

const FALLBACK_IMAGES = {
  sweets: '/images/thali-hero.jpg',
  namkeen: '/images/thali-hero.jpg',
  bakery: '/images/thali-hero.jpg',
  'fast-food': '/images/dish-burger.jpg',
  drinks: '/images/dish-bowl.jpg',
};

export function QROrderingPage() {
  const navigate = useNavigate();
  const { tables: storeTables, products: storeProducts, placeDemoOrder } = useStore();
  const { items, tableCode, setTableCode, addItem, clearCart, totalCount, totalAmount } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlToken = searchParams.get('token');
  const urlTable = searchParams.get('table');

  const [sessionState, setSessionState] = useState('loading'); // 'loading' | 'valid' | 'invalid'
  const [sessionError, setSessionError] = useState('');
  const [activeRestaurant, setActiveRestaurant] = useState(null);
  const [activeQrToken, setActiveQrToken] = useState(null);
  const [menuProducts, setMenuProducts] = useState(storeProducts);
  const [selectedItem, setSelectedItem] = useState(null);

  const [couponCode, setCouponCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const idempotencyKeyRef = useRef(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? `fc-${crypto.randomUUID()}`
      : `fc-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`
  );
  const [customerDetails, setCustomerDetails] = useState(() => (
    loadSavedCustomerDetails() || { fullName: '', phone: '', email: '', marketingConsent: false }
  ));
  const [customerErrors, setCustomerErrors] = useState({});

  useEffect(() => {
    let cancelled = false;
    async function validate() {
      setSessionState('loading');
      setSessionError('');
      setOrderError('');

      if (!isSupabaseConfigured) {
        if (!cancelled) {
          setTableCode(urlTable || 'T-01');
          setMenuProducts(storeProducts);
          setSessionState('valid');
        }
        return;
      }

      try {
        const res = await resolveQRSession({
          token: urlToken || null,
          tableCode: urlTable || tableCode || 'T-01',
        });

        if (cancelled) return;
        if (!res.valid) {
          setSessionState('invalid');
          setSessionError(res.reason || 'Invalid or expired QR code.');
          return;
        }

        setActiveRestaurant(res.restaurant);
        setActiveQrToken(res.qrToken);
        setTableCode(res.table.code);

        const menu = await fetchMenuByRestaurant(res.restaurant.id);
        if (!cancelled && menu.products.length > 0) {
          setMenuProducts(menu.products);
        }
        if (!cancelled) setSessionState('valid');
      } catch (err) {
        if (!cancelled) {
          setSessionState('invalid');
          setSessionError(err?.message || 'Unable to verify this QR code right now.');
        }
      }
    }

    validate();
    return () => {
      cancelled = true;
    };
  }, [urlToken, urlTable]);

  const handleSelectTable = (code) => {
    setTableCode(code);
    setConfirmedOrder(null);
    setSearchParams({ table: code }, { replace: true });
  };

  const handlePlaceOrder = async () => {
    if (items.length === 0) return;
    setOrderError('');

    const check = validateCustomerDetails(customerDetails);
    setCustomerErrors(check.errors);
    if (!check.valid) {
      setOrderError('Please complete your name, valid 10-digit Indian mobile number, and email address.');
      return;
    }

    setSubmitting(true);
    const snapshotItems = [...items];

    try {
      if (isSupabaseConfigured && activeQrToken) {
        const result = await placeOrderV2ViaRpc({
          qrToken: activeQrToken,
          items,
          couponCode: couponCode.trim() || null,
          customer: check.normalized,
          idempotencyKey: idempotencyKeyRef.current,
        });

        placeDemoOrder({
          table: result.table_code,
          orderType: 'dine_in',
          trackingToken: result.tracking_token || null,
          cartItems: items,
          subtotal: Number(result.subtotal),
          discount: Number(result.discount),
          total: Number(result.total),
          orderNumber: result.order_number,
          status: result.status,
          serverOrderId: result.order_id,
        });

        const confirmation = {
          orderNumber: result.order_number,
          orderType: 'dine_in',
          tableCode: result.table_code,
          trackingToken: result.tracking_token || null,
          status: result.status,
          subtotal: Number(result.subtotal),
          discount: Number(result.discount),
          total: Number(result.total),
          customer: check.normalized,
          items: snapshotItems,
          createdAt: new Date().toISOString(),
          savedToDb: true,
        };
        clearCart();
        setCouponCode('');
        idempotencyKeyRef.current =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? `fc-${crypto.randomUUID()}`
            : `fc-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
        navigate(`/order-success/${encodeURIComponent(result.order_number)}`, {
          state: { order: confirmation },
        });
        return;
      } else {
        const demo = placeDemoOrder({
          table: tableCode,
          orderType: 'dine_in',
          cartItems: items,
          subtotal: totalAmount,
          discount: 0,
          total: totalAmount,
        });
        const confirmation = {
          orderNumber: demo.id,
          orderType: 'dine_in',
          tableCode: demo.table,
          status: demo.status,
          subtotal: totalAmount,
          discount: 0,
          total: totalAmount,
          customer: check.normalized,
          items: snapshotItems,
          createdAt: demo.createdAt || new Date().toISOString(),
          savedToDb: false,
        };
        clearCart();
        setCouponCode('');
        navigate(`/order-success/${encodeURIComponent(demo.id)}`, {
          state: { order: confirmation },
        });
        return;
      }
    } catch (err) {
      setOrderError(err?.message || 'Could not place order. Please check required options and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resolveThumb = (product) => {
    const img = product.image || '';
    if (!img || img.includes('/images/nirmal/interior.jpg') || img.includes('/images/nirmal/food-showcase.jpg')) {
      return FALLBACK_IMAGES[product.categoryId] || '/images/thali-hero.jpg';
    }
    return img;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5EBDD] text-[#292724]">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        {/* High-Contrast QR Table Banner */}
        <div className="rounded-2xl border border-[#542D26]/15 bg-[#254638] p-6 text-[#F5EBDD] shadow-[0_12px_28px_rgba(37,70,56,0.18)]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#C87932] text-white">
                <QrCode className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#F5EBDD]/80">
                  {activeRestaurant?.name || 'Nirmal Sweets & Namkeen'} · Dine-In QR Ordering
                </p>
                <h1 className="mt-1 font-display text-2xl font-semibold text-white sm:text-3xl">
                  {sessionState === 'valid'
                    ? `Table ${tableCode}`
                    : sessionState === 'loading'
                    ? 'Checking QR Code...'
                    : 'QR Code Not Valid'}
                </h1>
                <p className="mt-1 text-[11px] text-[#F5EBDD]/75">
                  Dine In &amp; Counter Pickup Only — No Home Delivery.
                </p>
              </div>
            </div>

            {sessionState === 'valid' && !urlToken && (
              <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2">
                <label htmlFor="qr-table-switch" className="text-xs text-[#F5EBDD]/85">
                  Table:
                </label>
                <select
                  id="qr-table-switch"
                  value={tableCode}
                  onChange={(e) => handleSelectTable(e.target.value)}
                  className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
                >
                  {storeTables.map((t) => (
                    <option key={t.id} value={t.code} className="text-[#292724]">
                      {t.code}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {sessionState === 'valid' && urlToken && (
              <div className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-[#F5EBDD]">
                Locked to scanned QR table
              </div>
            )}
          </div>
        </div>

        {/* Loading State */}
        {sessionState === 'loading' && (
          <Card className="mt-8 flex items-center justify-center gap-3 p-12 text-sm text-[#6C655B]">
            <Loader2 className="h-5 w-5 animate-spin text-[#254638]" />
            <span>Verifying table QR code with Supabase...</span>
          </Card>
        )}

        {/* Invalid / Rotated QR Token State */}
        {sessionState === 'invalid' && (
          <Card className="mt-8 border-[#B91C1C]/30 bg-white p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#B91C1C]/10 text-[#B91C1C]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-[#292724]">
              This QR Code Cannot Be Used
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6C655B]">
              {sessionError} Please ask shop staff for the latest table QR code.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button variant="primary" size="sm" onClick={() => setSearchParams({ table: 'T-01' })}>
                Open Table T-01
              </Button>
              <Link to="/menu">
                <Button variant="outline" size="sm">Browse Menu</Button>
              </Link>
            </div>
          </Card>
        )}

        {/* Valid Session Content */}
        {sessionState === 'valid' && (
          <>
            {/* Order Confirmation */}
            {confirmedOrder && (
              <Card className="mt-6 border-[#254638]/30 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#254638]" />
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#292724]">
                        Order Confirmed: {confirmedOrder.orderNumber}
                      </h2>
                      <p className="mt-1 text-sm text-[#6C655B]">
                        Table {confirmedOrder.tableCode} · Status: <strong>{confirmedOrder.status}</strong> ·{' '}
                        {confirmedOrder.savedToDb
                          ? 'Saved to Supabase database.'
                          : 'Saved in local demo mode.'}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#C87932]">
                        Total: {formatCurrency(confirmedOrder.total, 'INR')}
                        {confirmedOrder.discount > 0 && ` (saved ${formatCurrency(confirmedOrder.discount, 'INR')})`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        downloadDigitalBill({
                          restaurantName: activeRestaurant?.name || 'Nirmal Sweets & Namkeen',
                          restaurantAddress: activeRestaurant?.address || 'Rewa Road, Manikpur, Muzaffarpur, Bihar',
                          orderNumber: confirmedOrder.orderNumber,
                          tableCode: confirmedOrder.tableCode,
                          createdAt: confirmedOrder.createdAt,
                          customerName: confirmedOrder.customer?.fullName,
                          customerEmail: confirmedOrder.customer?.email,
                          customerPhone: confirmedOrder.customer?.phone,
                          items: confirmedOrder.items || [],
                          subtotal: confirmedOrder.subtotal,
                          discount: confirmedOrder.discount,
                          total: confirmedOrder.total,
                          isDemo: true,
                        })
                      }
                    >
                      <Download className="h-4 w-4" />
                      Download Bill
                    </Button>
                    <Link to="/orders">
                      <Button variant="outline" size="sm">Track My Orders</Button>
                    </Link>
                  </div>
                </div>
              </Card>
            )}

            {orderError && (
              <Card className="mt-5 border-[#B91C1C]/35 bg-white p-4 text-sm text-[#991B1B]">
                {orderError}
              </Card>
            )}

            {/* Menu Heading */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#292724]">
                  Order from Menu
                </h2>
                <p className="text-xs text-[#6C655B]">
                  {isSupabaseConfigured && activeQrToken
                    ? 'Connected to live Supabase menu · Demo prices marked'
                    : 'Demo preview data'}
                </p>
              </div>
              <Link to="/scan" className="text-xs font-semibold text-[#254638] hover:underline">
                Scan QR Code
              </Link>
              <Link to={`/menu?table=${tableCode}`} className="text-xs font-semibold text-[#6C655B] hover:underline">
                Full Menu
              </Link>
            </div>

            {/* Clean Product Grid (no clipping, crisp images) */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {menuProducts.map((product) => (
                <Card key={product.id} className="flex items-start gap-3.5 p-3.5">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#EDE0CE]">
                    <img
                      src={resolveThumb(product)}
                      alt={product.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base leading-snug font-semibold text-[#292724]">
                      {product.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6C655B]">{product.unitLabel}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#C87932]">
                        {formatCurrency(product.price, 'INR')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedItem(product)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#254638] px-3 py-1.5 text-xs font-semibold text-[#F5EBDD] transition hover:bg-[#1B3429] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Customer Details & Place Order Summary */}
            {totalCount > 0 && (
              <Card className="mt-8 space-y-5 border-[#254638]/30 bg-white p-5 shadow-md">
                <CustomerDetailsForm
                  value={customerDetails}
                  onChange={setCustomerDetails}
                  errors={customerErrors}
                />

                <div className="flex flex-col justify-between gap-4 border-t border-[#542D26]/10 pt-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <ShoppingBag className="h-5 w-5 text-[#254638]" />
                    <div>
                      <p className="font-display text-base font-semibold text-[#292724]">
                        {totalCount} item{totalCount > 1 ? 's' : ''} for Table {tableCode}
                      </p>
                      <p className="text-xs text-[#6C655B]">
                        Estimated Total: {formatCurrency(totalAmount, 'INR')} (verified on server)
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Tag className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6C655B]" />
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Coupon code"
                        className="w-32 rounded-lg border border-[#542D26]/20 bg-[#F5EBDD] py-2 pr-2 pl-8 text-xs font-semibold uppercase text-[#292724] focus:border-[#254638] focus:outline-none"
                      />
                    </div>
                    <Button variant="primary" size="md" onClick={handlePlaceOrder} disabled={submitting}>
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      {submitting ? 'Placing Order...' : 'Place Table Order'}
                    </Button>
                  </div>
                </div>
              </Card>
            )}
          </>
        )}
      </main>

      <CustomizationModal
        item={selectedItem}
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        onAddToCart={addItem}
      />

      <Footer />
    </div>
  );
}
