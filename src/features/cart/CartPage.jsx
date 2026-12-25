import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowLeft, Info, Minus, Plus, Tag, CheckCircle2, Store, UtensilsCrossed, QrCode, Loader2, AlertTriangle } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { useTenant } from '../../context/TenantContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { placePickupOrderViaRpc } from '../../services/foodcraftDb';
import {
  CustomerDetailsForm,
  loadSavedCustomerDetails,
} from '../../components/order/CustomerDetailsForm';
import { validateCustomerDetails } from '../../utils/customerValidation';
import { formatCurrency } from '../../utils/format';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `fc-pk-${crypto.randomUUID()}`;
  }
  return `fc-pk-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
}

export function CartPage() {
  const navigate = useNavigate();
  const { tenant } = useTenant();
  const { items, tableCode, updateQuantity, removeItem, clearCart, totalAmount } = useCart();
  const { coupons, placeDemoOrder } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [orderType, setOrderType] = useState('pickup'); // ONLY 'pickup' | 'dine_in' — No Home Delivery
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const idempotencyKeyRef = useRef(makeIdempotencyKey());
  const [customerDetails, setCustomerDetails] = useState(() => (
    loadSavedCustomerDetails() || { fullName: '', phone: '', email: '', marketingConsent: false }
  ));
  const [customerErrors, setCustomerErrors] = useState({});

  const discount = appliedCoupon
    ? appliedCoupon.type === 'percent'
      ? Math.round((totalAmount * appliedCoupon.value) / 100)
      : Math.min(totalAmount, appliedCoupon.value)
    : 0;
  const finalTotal = Math.max(0, totalAmount - discount);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    const found = coupons.find((c) => c.active && c.code === code);
    if (!found) {
      setAppliedCoupon(null);
      setCouponMsg('Coupon code not found or inactive.');
      return;
    }
    if (found.minTotal && totalAmount < found.minTotal) {
      setAppliedCoupon(null);
      setCouponMsg(`Minimum demo total ₹${found.minTotal} needed for ${found.code}.`);
      return;
    }
    setAppliedCoupon(found);
    setCouponMsg(`Applied ${found.code}!`);
  };

  const handlePlaceOrder = async () => {
    if (items.length === 0 || submitting) return;
    setOrderError('');

    const check = validateCustomerDetails(customerDetails);
    setCustomerErrors(check.errors);
    if (!check.valid) {
      setOrderError('Please complete your name, valid 10-digit Indian mobile number, and email address.');
      return;
    }

    if (orderType === 'dine_in' && isSupabaseConfigured) {
      setOrderError('For live Dine-In orders, please scan your table QR code.');
      return;
    }

    const snapshotItems = [...items];
    setSubmitting(true);

    try {
      if (orderType === 'pickup' && isSupabaseConfigured) {
        const result = await placePickupOrderViaRpc({
          restaurantSlug: tenant.slug,
          items: snapshotItems,
          couponCode: appliedCoupon?.code || couponInput.trim().toUpperCase() || null,
          customer: check.normalized,
          idempotencyKey: idempotencyKeyRef.current,
        });

        placeDemoOrder({
          table: 'Counter Pickup',
          orderType: 'pickup',
          pickupToken: result.pickup_token,
          trackingToken: result.tracking_token || null,
          cartItems: snapshotItems,
          subtotal: Number(result.subtotal),
          discount: Number(result.discount),
          total: Number(result.total),
          orderNumber: result.order_number,
          status: result.status,
          serverOrderId: result.order_id,
        });

        const confirmation = {
          orderNumber: result.order_number,
          orderType: 'pickup',
          tableCode: 'Counter Pickup',
          pickupToken: result.pickup_token,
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
        setAppliedCoupon(null);
        setCouponInput('');
        idempotencyKeyRef.current = makeIdempotencyKey();
        navigate(`/order-success/${encodeURIComponent(result.order_number)}`, {
          state: { order: confirmation },
        });
        return;
      }

      // Offline / non-Supabase fallback (local demo only)
      const resolvedTable = orderType === 'pickup' ? 'Counter Pickup' : tableCode;
      const created = placeDemoOrder({
        table: resolvedTable,
        orderType,
        cartItems: snapshotItems,
        subtotal: totalAmount,
        discount,
        total: finalTotal,
      });

      const confirmation = {
        orderNumber: created.id,
        orderType,
        tableCode: resolvedTable,
        status: created.status,
        subtotal: totalAmount,
        discount,
        total: finalTotal,
        customer: check.normalized,
        items: snapshotItems,
        createdAt: created.createdAt || new Date().toISOString(),
        savedToDb: false,
      };

      clearCart();
      setAppliedCoupon(null);
      navigate(`/order-success/${encodeURIComponent(created.id)}`, {
        state: { order: confirmation },
      });
    } catch (err) {
      setOrderError(err?.message || 'Could not place order. Please review your cart and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5EBDD] text-[#292724]">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="green">
              {orderType === 'pickup' ? 'Counter Pickup' : `Dine In · Table ${tableCode}`}
            </Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-[#292724]">
              My Cart
            </h1>
            <p className="mt-1 text-xs font-medium text-[#542D26]">
              Dine In &amp; Counter Pickup Only — No Home Delivery.
            </p>
          </div>
          <Link to="/menu">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back to Menu
            </Button>
          </Link>
        </div>

        {items.length === 0 ? (
          <Card className="mt-8 p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#292724]/6 text-[#6C655B]">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-[#292724]">
              Your cart is empty
            </h2>
            <p className="mt-1.5 text-sm text-[#6C655B]">
              Open the menu to add sweets, namkeen, bakery items, fast food, or drinks.
            </p>
            <Link to="/menu" className="mt-6 inline-block">
              <Button variant="accent">Browse Menu</Button>
            </Link>
          </Card>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              {items.map((entry) => (
                <Card key={entry.cartKey} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-display text-base font-bold text-[#292724]">
                        {entry.quantity}× {entry.item.name}
                      </p>
                      {entry.options.length > 0 && (
                        <p className="mt-1 text-xs text-[#6C655B]">
                          {entry.options.map((o) => o.name).join(' • ')}
                        </p>
                      )}
                      {entry.note && (
                        <p className="mt-1 text-xs text-[#254638]">Note: {entry.note}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="inline-flex items-center rounded-lg border border-[#292724]/12 bg-[#F5EBDD]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(entry.cartKey, -1)}
                          className="p-1.5 text-[#292724] hover:text-[#254638] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[22px] text-center text-xs font-bold text-[#292724]">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(entry.cartKey, 1)}
                          className="p-1.5 text-[#292724] hover:text-[#254638] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="min-w-[56px] text-right font-bold text-[#292724]">
                        {formatCurrency(entry.total, 'INR')}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(entry.cartKey)}
                        aria-label="Remove item"
                        className="text-[#6C655B] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
              <button
                type="button"
                onClick={() => {
                  clearCart();
                  setAppliedCoupon(null);
                  setCouponMsg('');
                }}
                className="text-xs font-semibold text-[#6C655B] hover:text-rose-600 cursor-pointer"
              >
                Clear Cart
              </button>
            </div>

            <Card className="h-fit p-6 lg:col-span-5">
              <h2 className="font-display text-lg font-bold text-[#292724]">
                Order Summary
              </h2>

              {/* Strictly Dine In or Counter Pickup — NO Home Delivery */}
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-[#542D26]">Choose Order Type</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderType('pickup')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
                      orderType === 'pickup'
                        ? 'border-[#254638] bg-[#254638] text-[#F5EBDD]'
                        : 'border-[#542D26]/15 bg-[#F5EBDD]/50 text-[#292724] hover:border-[#254638]'
                    }`}
                  >
                    <Store className="h-3.5 w-3.5" />
                    Counter Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType('dine_in')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
                      orderType === 'dine_in'
                        ? 'border-[#254638] bg-[#254638] text-[#F5EBDD]'
                        : 'border-[#542D26]/15 bg-[#F5EBDD]/50 text-[#292724] hover:border-[#254638]'
                    }`}
                  >
                    <UtensilsCrossed className="h-3.5 w-3.5" />
                    Dine In
                  </button>
                </div>

                {orderType === 'pickup' ? (
                  <p className="mt-2 rounded-lg border border-[#C87932]/25 bg-[#F5EBDD] px-3 py-2 text-[11px] text-[#542D26]">
                    Please collect your order directly from the restaurant counter. We do not offer home delivery.
                  </p>
                ) : (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#254638]/20 bg-[#F5EBDD] px-3 py-2 text-[11px] text-[#254638]">
                    <span>Table: <strong>{tableCode}</strong></span>
                    <Link to="/scan" className="inline-flex items-center gap-1 font-semibold underline">
                      <QrCode className="h-3 w-3" />
                      Scan Table QR
                    </Link>
                  </div>
                )}
              </div>

              <form onSubmit={handleApplyCoupon} className="mt-4 flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C655B]" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon (e.g. DEMO10)"
                    className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] py-2 pr-3 pl-9 text-xs font-semibold uppercase text-[#292724] focus:border-[#254638] focus:outline-none"
                  />
                </div>
                <Button type="submit" variant="outline" size="sm">Apply</Button>
              </form>
              {couponMsg && (
                <p className={`mt-1.5 text-xs ${appliedCoupon ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {couponMsg}
                </p>
              )}

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-[#6C655B]">
                  <span>Demo Subtotal</span>
                  <span>{formatCurrency(totalAmount, 'INR')}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({appliedCoupon.code})</span>
                    <span>-{formatCurrency(discount, 'INR')}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#292724]/10 pt-2 font-display text-base font-bold text-[#292724]">
                  <span>Demo Total</span>
                  <span>{formatCurrency(finalTotal, 'INR')}</span>
                </div>
              </div>

              <div className="mt-4">
                <CustomerDetailsForm
                  value={customerDetails}
                  onChange={setCustomerDetails}
                  errors={customerErrors}
                />
              </div>

              {orderError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/8 p-3 text-xs text-[#991B1B]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{orderError}</span>
                </div>
              )}

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#EDE0CE] p-3 text-xs text-[#542D26]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {orderType === 'pickup' && isSupabaseConfigured
                    ? 'Live Counter Pickup: prices, coupons, and pickup token are verified securely on Supabase. No payment is charged online.'
                    : 'Dine-In orders require scanning your table QR code so the correct table is locked automatically.'}
                </span>
              </div>

              {orderType === 'dine_in' && isSupabaseConfigured ? (
                <Link to="/scan" className="mt-4 block">
                  <Button variant="accent" className="w-full">
                    <QrCode className="h-4 w-4" />
                    Scan Table QR to Order
                  </Button>
                </Link>
              ) : (
                <Button
                  variant="accent"
                  className="mt-4 w-full"
                  onClick={handlePlaceOrder}
                  disabled={submitting}
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {submitting
                    ? 'Placing Order...'
                    : orderType === 'pickup'
                    ? 'Place Counter Pickup Order'
                    : 'Place Dine-In Order'}
                </Button>
              )}
              <Link to="/track-order" className="mt-2.5 block">
                <Button variant="outline" className="w-full" size="sm">
                  Track Order
                </Button>
              </Link>
            </Card>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
