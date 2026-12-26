import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../context/StoreContext';
import { useTenant } from '../../context/TenantContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { fetchTrackedOrder } from '../../services/foodcraftDb';
import { formatCurrency } from '../../utils/format';

const DINE_IN_STEPS = [
  { key: 'New', label: 'Order Placed', tsField: 'createdAt' },
  { key: 'Accepted', label: 'Order Accepted', tsField: 'acceptedAt' },
  { key: 'Preparing', label: 'Preparing', tsField: 'preparingAt' },
  { key: 'Ready', label: 'Ready', tsField: 'readyAt' },
  { key: 'Served', label: 'Served', tsField: 'servedAt' },
];

const PICKUP_STEPS = [
  { key: 'New', label: 'Order Placed', tsField: 'createdAt' },
  { key: 'Accepted', label: 'Order Accepted', tsField: 'acceptedAt' },
  { key: 'Preparing', label: 'Preparing', tsField: 'preparingAt' },
  { key: 'Ready', label: 'Ready for Pickup', tsField: 'readyAt' },
  { key: 'Collected', label: 'Collected', tsField: 'collectedAt' },
];

const TERMINAL_STATUSES = new Set(['Served', 'Collected', 'Completed', 'Cancelled']);

function stepIndexForStatus(status) {
  if (status === 'New') return 0;
  if (status === 'Accepted') return 1;
  if (status === 'Preparing') return 2;
  if (status === 'Ready') return 3;
  if (status === 'Completed' || status === 'Served' || status === 'Collected') return 4;
  return 0;
}

function normalizeServerOrder(d) {
  return {
    id: d.order_number,
    orderType: d.order_type,
    table: d.table_code,
    pickupToken: d.pickup_token || null,
    status: d.status,
    subtotal: Number(d.subtotal || 0),
    discount: Number(d.discount || 0),
    total: Number(d.total || 0),
    restaurantName: d.restaurant_name,
    restaurantAddress: d.restaurant_address,
    createdAt: d.created_at,
    acceptedAt: d.accepted_at,
    preparingAt: d.preparing_at,
    readyAt: d.ready_at,
    servedAt: d.served_at,
    collectedAt: d.collected_at,
    cancelledAt: d.cancelled_at,
    expiresAt: d.expires_at,
    items: (d.items || []).map((i) => ({
      name: i.name,
      qty: i.qty,
      unitPrice: Number(i.unit_price || 0),
      lineTotal: Number(i.line_total || 0),
    })),
    source: 'supabase',
  };
}

export function TrackOrderPage() {
  const { orderId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { orders } = useStore();
  const { tenant } = useTenant();

  const rawParam = (orderId || '').trim();
  const isTrackingToken = rawParam.length >= 32;

  const [lookupInput, setLookupInput] = useState(rawParam);
  const [serverOrder, setServerOrder] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured && isTrackingToken);
  const [error, setError] = useState('');
  const [refreshedAt, setRefreshedAt] = useState(null);

  const loadFromServer = useCallback(async (token) => {
    if (!isSupabaseConfigured || !token || token.length < 32) return;
    setError('');
    try {
      const data = await fetchTrackedOrder(token);
      if (data) {
        setServerOrder(normalizeServerOrder(data));
      } else {
        setServerOrder(null);
      }
      setRefreshedAt(new Date().toLocaleTimeString('en-IN'));
    } catch (err) {
      setError(err?.message || 'Unable to load order status right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLookupInput(rawParam);
    if (!isSupabaseConfigured || !isTrackingToken) {
      setServerOrder(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    loadFromServer(rawParam);
  }, [rawParam, isTrackingToken, loadFromServer]);

  // Poll live status every 12s while order is active (zero anon RLS exposure)
  useEffect(() => {
    if (!isSupabaseConfigured || !isTrackingToken) return;
    if (serverOrder && TERMINAL_STATUSES.has(serverOrder.status)) return;

    const timer = setInterval(() => {
      loadFromServer(rawParam);
    }, 12000);
    return () => clearInterval(timer);
  }, [rawParam, isTrackingToken, serverOrder?.status, loadFromServer]);

  // Fallback for same-session orders passed via checkout state or StoreContext
  const targetUpper = rawParam.toUpperCase();
  const localMatch =
    orders.find((o) => String(o.id).toUpperCase() === targetUpper) ||
    (state?.order &&
    (String(state.order.orderNumber).toUpperCase() === targetUpper ||
      (state.order.trackingToken && state.order.trackingToken === rawParam))
      ? {
          id: state.order.orderNumber,
          table: state.order.tableCode,
          orderType: state.order.orderType,
          pickupToken: state.order.pickupToken || null,
          status: state.order.status,
          total: state.order.total,
          createdAt: state.order.createdAt,
          items: (state.order.items || []).map((i) => ({
            name: i.item?.name || i.name,
            qty: i.quantity || i.qty,
          })),
          source: 'session',
        }
      : null);

  const matchedOrder = serverOrder || localMatch;
  const isPickup =
    matchedOrder?.orderType === 'pickup' ||
    matchedOrder?.orderType === 'counter_pickup' ||
    matchedOrder?.table === 'Counter Pickup';
  const steps = isPickup ? PICKUP_STEPS : DINE_IN_STEPS;
  const activeIndex = matchedOrder ? stepIndexForStatus(matchedOrder.status) : 0;

  const handleLookup = (e) => {
    e.preventDefault();
    const cleaned = lookupInput.trim();
    if (!cleaned) return;
    navigate(`/track-order/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5EBDD] text-[#292724]">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
            {matchedOrder?.restaurantName || tenant.name}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#292724]">
            Track Order
          </h1>
          <p className="mt-1 text-sm text-[#6C655B]">
            Dine In &amp; Counter Pickup Only — No Home Delivery.
          </p>
        </div>

        {/* Lookup Bar */}
        <form onSubmit={handleLookup} className="mt-6 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6C655B]" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Paste your secure tracking token"
              className="w-full rounded-lg border border-[#542D26]/20 bg-white py-2.5 pr-3 pl-10 text-sm text-[#292724] focus:border-[#254638] focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" size="md">
            Track
          </Button>
        </form>

        {loading && (
          <Card className="mt-8 flex items-center justify-center gap-2 p-10 text-sm text-[#6C655B]">
            <Loader2 className="h-5 w-5 animate-spin text-[#254638]" />
            <span>Checking live order status...</span>
          </Card>
        )}

        {error && (
          <Card className="mt-6 border-[#B91C1C]/30 bg-white p-4 text-sm text-[#991B1B]">
            {error}
          </Card>
        )}

        {!loading && rawParam && !matchedOrder && (
          <Card className="mt-8 p-8 text-center">
            <AlertTriangle className="mx-auto h-9 w-9 text-[#C87932]" />
            <h2 className="mt-3 font-display text-xl font-semibold text-[#292724]">
              {isTrackingToken ? 'Tracking Link Invalid or Expired' : 'Secure Tracking Token Required'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6C655B]">
              {isTrackingToken
                ? 'This tracking link is not valid or has expired (tracking links expire after 7 days).'
                : 'For customer privacy, cross-device tracking requires the full secure tracking link/token issued at checkout—not a short order number.'}
            </p>
            <Link to="/orders" className="mt-5 inline-block">
              <Button variant="outline" size="sm">View My Orders</Button>
            </Link>
          </Card>
        )}

        {!loading && matchedOrder && (
          <Card className="mt-8 overflow-hidden p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#542D26]/12 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-semibold text-[#292724]">
                    {matchedOrder.id}
                  </h2>
                  <Badge tone="green">
                    {isPickup ? 'Counter Pickup' : `Table ${matchedOrder.table}`}
                  </Badge>
                </div>
                {isPickup && matchedOrder.pickupToken && (
                  <p className="mt-1 font-mono text-sm font-bold text-[#C87932]">
                    Pickup Token: {matchedOrder.pickupToken}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#6C655B]">
                  {isPickup
                    ? 'Collect directly at the restaurant counter when marked Ready for Pickup.'
                    : 'Your order will be served directly at your table.'}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (isTrackingToken && isSupabaseConfigured) {
                    loadFromServer(rawParam);
                  } else {
                    setRefreshedAt(new Date().toLocaleTimeString('en-IN'));
                  }
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
            </div>

            {matchedOrder.status === 'Cancelled' ? (
              <div className="my-6 rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/8 p-5 text-[#991B1B]">
                <div className="flex items-start gap-3">
                  <XCircle className="mt-0.5 h-7 w-7 shrink-0" />
                  <div>
                    <p className="font-display text-lg font-semibold">
                      Sorry, This Order Was Cancelled
                    </p>
                    <p className="mt-1 text-xs">
                      {matchedOrder.cancelledAt
                        ? `Cancelled on ${new Date(matchedOrder.cancelledAt).toLocaleString('en-IN')}.`
                        : 'This order is no longer being prepared.'}
                    </p>
                    <p className="mt-2 text-xs text-[#6C655B]">
                      If you already paid at the counter or have questions, please speak with staff at{' '}
                      <strong>{matchedOrder.restaurantName || tenant.name}</strong>. No automatic online refund is claimed unless confirmed.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <ol className="relative my-8 space-y-6 border-l-2 border-[#542D26]/15 pl-6">
                {steps.map((step, idx) => {
                  const done = idx < activeIndex;
                  const current = idx === activeIndex;
                  const tsValue = matchedOrder[step.tsField];
                  return (
                    <li key={step.key} className="relative">
                      <span
                        className={`absolute -left-[33px] flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                          done || current
                            ? 'border-[#254638] bg-[#254638] text-white'
                            : 'border-[#542D26]/25 bg-white text-transparent'
                        }`}
                      >
                        {done || current ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3 w-3" />}
                      </span>
                      <p
                        className={`font-display text-base font-semibold ${
                          current ? 'text-[#254638]' : done ? 'text-[#292724]' : 'text-[#6C655B]/70'
                        }`}
                      >
                        {step.label}
                        {current && (
                          <span className="ml-2 rounded-full bg-[#C87932]/15 px-2 py-0.5 font-sans text-[11px] font-semibold text-[#8C4E18]">
                            Current
                          </span>
                        )}
                      </p>
                      {tsValue && (
                        <p className="mt-0.5 text-[11px] text-[#6C655B]">
                          {new Date(tsValue).toLocaleString('en-IN')}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="border-t border-[#542D26]/12 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6C655B]">
                Ordered Items
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {(matchedOrder.items || []).map((item, idx) => (
                  <li key={idx} className="text-[#292724]">
                    <strong className="text-[#254638]">{item.qty}×</strong> {item.name}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm font-semibold text-[#C87932]">
                Total: {formatCurrency(Number(matchedOrder.total || 0), 'INR')}
              </p>
            </div>

            {refreshedAt && (
              <p className="mt-4 text-[11px] text-[#6C655B]">
                {matchedOrder.source === 'supabase'
                  ? `Live Supabase status · Last checked: ${refreshedAt}`
                  : `Session status · Last checked: ${refreshedAt}`}
              </p>
            )}
          </Card>
        )}

        <div className="mt-6 flex items-start gap-2 rounded-xl border border-[#542D26]/10 bg-white/70 p-3.5 text-xs text-[#6C655B]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
          <span>
            Zero customer PII (phone number, email, or name) is ever exposed in tracking links or public RPC responses. Active orders auto-refresh every 12 seconds.
          </span>
        </div>
      </main>

      <Footer />
    </div>
  );
}
