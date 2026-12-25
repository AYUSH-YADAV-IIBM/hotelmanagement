import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  MapPin,
  ArrowRight,
  ShoppingBag,
  Clock,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useTenant } from '../../context/TenantContext';
import { downloadDigitalBill } from '../../utils/digitalInvoice';
import { formatCurrency } from '../../utils/format';

export function OrderSuccessPage() {
  const { orderId } = useParams();
  const { state } = useLocation();
  const { tenant } = useTenant();

  const order = state?.order || null;
  const [copied, setCopied] = useState(false);

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F5EBDD] text-[#292724]">
        <Navbar />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-14">
          <Card className="w-full p-8 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-[#C87932]" />
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#292724]">
              Order Details Not Available
            </h1>
            <p className="mt-2 text-sm text-[#6C655B]">
              For your privacy, order confirmation details are shown right after checkout and never embedded in public URLs.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to={`/track-order/${encodeURIComponent(orderId || '')}`}>
                <Button variant="primary" size="sm">Track Order</Button>
              </Link>
              <Link to="/menu">
                <Button variant="outline" size="sm">Back to Menu</Button>
              </Link>
            </div>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const isPickup = order.orderType === 'pickup' || order.orderType === 'counter_pickup';
  const trackingKey = order.trackingToken || order.orderNumber;
  const trackingUrl =
    typeof window !== 'undefined' && order.trackingToken
      ? `${window.location.origin}/track-order/${encodeURIComponent(order.trackingToken)}`
      : null;

  const handleCopyTracking = async () => {
    if (!trackingUrl) return;
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5EBDD] text-[#292724]">
      <Navbar />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <Card className="fc-fade-up overflow-hidden border-[#254638]/20 bg-white">
          <div className="bg-[#254638] px-6 py-8 text-center text-[#F5EBDD]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#C87932] text-white shadow-lg">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="mt-4 font-display text-3xl font-semibold text-white">
              Thank You! Your Order Has Been Placed.
            </h1>
            <p className="mt-2 text-sm text-[#F5EBDD]/85">
              Order Number: <strong className="font-mono text-white">{order.orderNumber}</strong>
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            {/* Mode Badge */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#542D26]/12 bg-[#F5EBDD]/70 p-4">
              <div>
                <Badge tone="green">{isPickup ? 'Counter Pickup' : 'Dine In'}</Badge>
                <p className="mt-1.5 font-display text-lg font-semibold text-[#292724]">
                  {isPickup
                    ? `Pickup Token: ${order.pickupToken || order.orderNumber}`
                    : `Table ${order.tableCode}`}
                </p>
                <p className="text-xs text-[#6C655B]">
                  {isPickup
                    ? 'Please collect your order directly from the restaurant counter.'
                    : 'Your order will be served directly at your table.'}
                </p>
              </div>
              <div className="text-right text-xs text-[#6C655B]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#C87932]" />
                  {new Date(order.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Ordered Items */}
            <div>
              <h2 className="font-display text-lg font-semibold text-[#292724]">Ordered Items</h2>
              <div className="mt-3 divide-y divide-[#542D26]/10 border-y border-[#542D26]/10">
                {(order.items || []).map((entry, idx) => {
                  const name = entry.item?.name || entry.name || 'Item';
                  const qty = entry.quantity || entry.qty || 1;
                  const lineTotal = entry.total ?? (entry.unitPrice || 0) * qty;
                  return (
                    <div key={idx} className="flex items-center justify-between py-3 text-sm">
                      <span>
                        <strong className="text-[#254638]">{qty}×</strong> {name}
                      </span>
                      <span className="font-semibold text-[#292724]">
                        {formatCurrency(Number(lineTotal), 'INR')}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 space-y-1.5 text-sm">
                <div className="flex justify-between text-[#6C655B]">
                  <span>Subtotal</span>
                  <span>{formatCurrency(Number(order.subtotal || 0), 'INR')}</span>
                </div>
                {Number(order.discount || 0) > 0 && (
                  <div className="flex justify-between text-[#254638]">
                    <span>Discount</span>
                    <span>-{formatCurrency(Number(order.discount), 'INR')}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#542D26]/12 pt-2 font-display text-lg font-semibold text-[#292724]">
                  <span>Total</span>
                  <span className="text-[#C87932]">{formatCurrency(Number(order.total || 0), 'INR')}</span>
                </div>
              </div>
            </div>

            {/* Store Notice */}
            <p className="inline-flex items-start gap-2 text-xs text-[#6C655B]">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#254638]" />
              <span>
                {tenant.name} — {tenant.editableInfo.address} · Dine In &amp; Counter Pickup Only (No Home Delivery).
              </span>
            </p>

            {/* Shareable Cross-Device Tracking Link (zero PII) */}
            {trackingUrl && (
              <div className="rounded-xl border border-[#254638]/20 bg-[#F5EBDD]/60 p-4">
                <p className="text-xs font-semibold text-[#254638]">
                  Cross-Device Live Tracking Link (Zero Personal Info)
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg border border-[#542D26]/15 bg-white px-3 py-1.5 text-[11px] text-[#292724]">
                    {trackingUrl}
                  </code>
                  <Button variant="outline" size="sm" onClick={handleCopyTracking}>
                    {copied ? <Check className="h-3.5 w-3.5 text-[#254638]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy Link'}
                  </Button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to={`/track-order/${encodeURIComponent(trackingKey)}`} state={{ order }}>
                <Button variant="primary" size="md">
                  Track My Order
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="md"
                onClick={() =>
                  downloadDigitalBill({
                    restaurantName: tenant.name,
                    restaurantAddress: tenant.editableInfo.address,
                    orderNumber: order.orderNumber,
                    tableCode: isPickup ? 'Counter Pickup' : order.tableCode,
                    createdAt: order.createdAt,
                    customerName: order.customer?.fullName,
                    customerEmail: order.customer?.email,
                    customerPhone: order.customer?.phone,
                    items: order.items || [],
                    subtotal: order.subtotal,
                    discount: order.discount,
                    total: order.total,
                    isDemo: !order.savedToDb,
                  })
                }
              >
                <Download className="h-4 w-4" />
                Download Invoice
              </Button>
              <Link to="/menu">
                <Button variant="ghost" size="md">
                  <ShoppingBag className="h-4 w-4" />
                  Continue Shopping
                </Button>
              </Link>
            </div>

            <p className="text-[11px] text-[#6C655B]">
              {order.savedToDb
                ? 'Saved to database. Email invoice delivery requires server-side email provider configuration.'
                : 'Recorded in local demo session only.'}
            </p>
          </div>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
