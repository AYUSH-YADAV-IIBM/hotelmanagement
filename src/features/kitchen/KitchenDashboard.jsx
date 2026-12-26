import { useState } from 'react';
import { Flame, Sparkles, CakeSlice, Cookie, CupSoda, ChefHat, Clock, CheckCircle2, Printer, XCircle } from 'lucide-react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { Button } from '../../components/ui/Button';
import { CancelOrderModal } from '../../components/order/CancelOrderModal';
import { useStore } from '../../context/StoreContext';

const NAV_ITEMS = [
  { id: 'all', label: 'All Counters', icon: ChefHat },
  { id: 'Sweet Counter', label: 'Sweet Counter', icon: Sparkles },
  { id: 'Namkeen Packing', label: 'Namkeen Packing', icon: Cookie },
  { id: 'Bakery & Oven', label: 'Bakery & Oven', icon: CakeSlice },
  { id: 'Fast Food & Chaat', label: 'Fast Food & Chaat', icon: Flame },
  { id: 'Drinks Counter', label: 'Drinks Counter', icon: CupSoda },
];

const COLUMNS = [
  { id: 'New', title: 'New', accent: 'border-t-[#B91C1C]', pill: 'bg-[#B91C1C] text-white' },
  { id: 'Accepted', title: 'Accepted', accent: 'border-t-sky-500', pill: 'bg-sky-600 text-white' },
  { id: 'Preparing', title: 'Preparing', accent: 'border-t-[#C87932]', pill: 'bg-[#C87932] text-white' },
  { id: 'Ready', title: 'Ready', accent: 'border-t-[#254638]', pill: 'bg-[#254638] text-[#F5EBDD]' },
  { id: 'Completed', title: 'Done', accent: 'border-t-stone-500', pill: 'bg-stone-600 text-stone-100' },
];

const DONE_STATUSES = new Set(['Served', 'Collected', 'Completed']);

function printKitchenTicket(order) {
  const win = window.open('', '_blank', 'width=360,height=520');
  if (!win) return;
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const label =
    order.orderType === 'counter_pickup' || order.table === 'Counter Pickup'
      ? `Counter Pickup${order.pickupToken ? ` · ${order.pickupToken}` : ''}`
      : `Table ${order.table}`;
  const itemsHtml = (order.items || [])
    .map(
      (i) =>
        `<div style="padding:6px 0;border-bottom:1px dashed #ccc;"><strong>${Number(i.qty)}x</strong> ${esc(i.name)}${
          i.notes ? `<div style="font-size:11px;color:#555;">Note: ${esc(i.notes)}</div>` : ''
        }</div>`
    )
    .join('');
  win.document.write(
    `<!doctype html><html><head><title>Ticket ${esc(order.id)}</title></head><body style="font-family:monospace;padding:16px;">
      <h2 style="margin:0;">Nirmal Sweets &amp; Namkeen</h2>
      <p style="margin:2px 0 8px;font-size:11px;">Kitchen Ticket · ${esc(order.station)}</p>
      <div style="font-size:18px;font-weight:bold;">${esc(order.id)}</div>
      <div style="font-size:13px;margin-bottom:10px;">${esc(label)}</div>
      ${itemsHtml}
      <script>window.print();<\/script>
    </body></html>`
  );
  win.document.close();
}

export function KitchenDashboard() {
  const { orders, ordersSource, setOrderStatus } = useStore();
  const [stationFilter, setStationFilter] = useState('all');
  const [cancelTarget, setCancelTarget] = useState(null);

  const visibleOrders = orders.filter(
    (o) => stationFilter === 'all' || o.station === stationFilter
  );

  return (
    <DashboardShell
      roleLabel="Kitchen Display"
      navItems={NAV_ITEMS}
      activeTab={stationFilter}
      onTabChange={setStationFilter}
      theme="dark"
      headerRight={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C87932]/40 bg-[#C87932]/15 px-3 py-1 text-xs font-semibold text-[#F5EBDD]">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          {ordersSource === 'supabase' ? 'Live Sync' : 'Demo Sync'}
        </span>
      }
    >
      {/* Compact Touchscreen Status Summary Bar */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {COLUMNS.map((col) => {
          const count = visibleOrders.filter((o) =>
            col.id === 'Completed' ? DONE_STATUSES.has(o.status) : o.status === col.id
          ).length;
          return (
            <div
              key={`summary-${col.id}`}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#252320] px-4 py-3"
            >
              <span className="text-xs font-semibold text-stone-300">{col.title}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${col.pill}`}>
                {count}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {COLUMNS.map((col) => {
          const colOrders = visibleOrders.filter((o) =>
            col.id === 'Completed' ? DONE_STATUSES.has(o.status) : o.status === col.id
          );
          return (
            <div key={col.id} className="flex flex-col gap-3">
              <div
                className={`flex items-center justify-between rounded-xl border border-white/10 border-t-4 bg-[#252320] px-4 py-3 ${col.accent}`}
              >
                <span className="font-sans text-sm font-bold tracking-wide text-[#F5EBDD]">
                  {col.title}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${col.pill}`}>
                  {colOrders.length}
                </span>
              </div>

              {colOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/12 bg-[#252320]/60 p-6 text-center text-xs text-stone-400">
                  No orders here
                </div>
              ) : (
                colOrders.map((order) => (
                  <div
                    key={order.id}
                    className={`rounded-xl border bg-[#2E2B27] p-5 shadow-md transition-all duration-200 ${
                      order.priority === 'rush' && order.status !== 'Completed'
                        ? 'border-[#B91C1C]'
                        : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-sans text-xl font-bold tracking-tight tabular-nums text-white sm:text-2xl">
                            {order.id}
                          </span>
                          {order.priority === 'rush' && order.status !== 'Completed' && (
                            <span className="rounded-full bg-[#B91C1C] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                              Urgent
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#C87932]">
                          {order.orderType === 'counter_pickup' || order.table === 'Counter Pickup'
                            ? `Pickup${order.pickupToken ? `: ${order.pickupToken}` : ''}`
                            : `Table ${order.table}`}{' '}
                          · {order.station}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#252320] px-2 py-1 text-xs font-semibold text-stone-200">
                        <Clock className="h-3.5 w-3.5 text-[#C87932]" />
                        {order.minutesOpen}m
                      </span>
                    </div>

                    <ul className="mt-4 space-y-2 border-t border-white/10 pt-3.5">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="text-sm">
                          <p className="font-medium text-[#F5EBDD]">
                            <span className="mr-1.5 inline-block rounded bg-[#C87932]/25 px-1.5 py-0.5 text-xs font-bold text-[#F5EBDD]">
                              {item.qty}×
                            </span>
                            {item.name}
                          </p>
                          {item.notes && (
                            <p className="mt-0.5 text-xs text-amber-300">{item.notes}</p>
                          )}
                        </li>
                      ))}
                    </ul>

                    {order.status === 'New' && (
                      <div className="mt-5 flex flex-col gap-2">
                        <Button
                          variant="saffron"
                          size="sm"
                          className="w-full"
                          onClick={() => setOrderStatus(order.id, 'Accepted')}
                        >
                          Accept Order
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full border-white/20 text-[#F5EBDD] hover:border-[#C87932] hover:text-white"
                          onClick={() => setOrderStatus(order.id, 'Preparing')}
                        >
                          Start Cooking
                        </Button>
                      </div>
                    )}
                    {order.status === 'Accepted' && (
                      <Button
                        variant="saffron"
                        size="md"
                        className="mt-5 w-full"
                        onClick={() => setOrderStatus(order.id, 'Preparing')}
                      >
                        Start Cooking
                      </Button>
                    )}
                    {order.status === 'Preparing' && (
                      <Button
                        variant="primary"
                        size="md"
                        className="mt-5 w-full"
                        onClick={() => setOrderStatus(order.id, 'Ready')}
                      >
                        Mark Ready
                      </Button>
                    )}
                    {order.status === 'Ready' && (
                      <Button
                        variant="dark"
                        size="md"
                        className="mt-5 w-full border border-white/15"
                        onClick={() =>
                          setOrderStatus(
                            order.id,
                            order.orderType === 'counter_pickup' || order.table === 'Counter Pickup'
                              ? 'Collected'
                              : 'Served'
                          )
                        }
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {order.orderType === 'counter_pickup' || order.table === 'Counter Pickup'
                          ? 'Mark Collected'
                          : 'Mark Served'}
                      </Button>
                    )}
                    {DONE_STATUSES.has(order.status) && (
                      <div className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#254638]/40 py-2 text-xs font-semibold text-[#F5EBDD]">
                        <CheckCircle2 className="h-4 w-4" />
                        {order.status}
                      </div>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() => printKitchenTicket(order)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-300 transition hover:text-white cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print Ticket
                      </button>
                      {!DONE_STATUSES.has(order.status) && order.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(order)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 transition hover:text-rose-300 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>

      <CancelOrderModal
        order={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            setOrderStatus(cancelTarget.id, 'Cancelled');
            setCancelTarget(null);
          }
        }}
      />
    </DashboardShell>
  );
}
