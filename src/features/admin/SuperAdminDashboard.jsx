import { useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  CreditCard,
  Wallet,
  BarChart3,
  Settings,
  Search,
  AlertCircle,
  Check,
} from 'lucide-react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../utils/format';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'restaurants', label: 'Restaurants', icon: Building2 },
  { id: 'add-restaurant', label: 'Add Restaurant', icon: PlusCircle },
  { id: 'plans', label: 'Plans', icon: CreditCard },
  { id: 'payments', label: 'Payments', icon: Wallet },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function SuperAdminDashboard() {
  const { restaurants, addRestaurant } = useStore();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [plan, setPlan] = useState('Starter');
  const [tables, setTables] = useState(10);
  const [addedMsg, setAddedMsg] = useState(false);

  const filtered = restaurants.filter(
    (t) =>
      t.name.toLowerCase().includes(query.toLowerCase()) ||
      t.slug.toLowerCase().includes(query.toLowerCase())
  );

  const handleAdd = (e) => {
    e.preventDefault();
    if (!name.trim() || !location.trim()) return;
    addRestaurant({ name: name.trim(), location: location.trim(), plan, tables });
    setName('');
    setLocation('');
    setAddedMsg(true);
    setTimeout(() => setAddedMsg(false), 2500);
    setActiveTab('restaurants');
  };

  return (
    <DashboardShell
      roleLabel="Super Admin"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      platform
      headerRight={<Badge tone="navy">Multi-Restaurant</Badge>}
    >
      <div className="space-y-6">
        {(activeTab === 'dashboard' || activeTab === 'restaurants') && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Restaurants" value={restaurants.length} trend="Separate menus & data" icon={Building2} tone="navy" />
              <StatCard label="Plans" value="3" trend="Starter, Growth, Pro" icon={CreditCard} tone="orange" />
              <StatCard label="Payments" value="Demo" trend="Live gateway not connected" icon={Wallet} tone="emerald" />
            </div>

            <Card className="overflow-hidden">
              <div className="flex flex-col justify-between gap-3 border-b border-[#292724]/8 px-6 py-4 sm:flex-row sm:items-center">
                <h2 className="font-display text-base font-bold text-[#292724]">Restaurants</h2>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C655B]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search restaurants..."
                    className="w-full rounded-xl border border-[#292724]/12 bg-[#F5EBDD] py-2 pr-3 pl-9 text-sm"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F5EBDD] text-xs font-semibold uppercase tracking-wider text-[#6C655B]">
                    <tr>
                      <th className="px-6 py-3">Restaurant</th>
                      <th className="px-6 py-3">Plan</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Tables</th>
                      <th className="px-6 py-3 text-right">Monthly Fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#292724]/6">
                    {filtered.map((t) => (
                      <tr key={t.id} className="hover:bg-[#F5EBDD]/60 transition">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-[#292724]">{t.name}</p>
                          <p className="text-xs text-[#6C655B]">{t.location}</p>
                        </td>
                        <td className="px-6 py-4"><Badge tone="navy">{t.plan}</Badge></td>
                        <td className="px-6 py-4"><Badge tone={t.status === 'Active' ? 'emerald' : 'orange'}>{t.status}</Badge></td>
                        <td className="px-6 py-4 text-[#6C655B]">{t.tables}</td>
                        <td className="px-6 py-4 text-right font-semibold text-[#292724]">
                          {t.mrr ? formatCurrency(t.mrr, 'USD') : 'Demo'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}

        {activeTab === 'add-restaurant' && (
          <Card className="max-w-xl p-6">
            <h2 className="font-display text-lg font-bold text-[#292724]">Add Restaurant (Demo)</h2>
            <p className="mt-1 text-sm text-[#6C655B]">
              Adds a new separate restaurant entry to the demo list.
            </p>
            {addedMsg && <Badge tone="emerald" className="mt-3"><Check className="h-3.5 w-3.5" /> Added</Badge>}
            <form onSubmit={handleAdd} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6C655B]">Restaurant Name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Royal Mithai House" className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6C655B]">City / Location</label>
                <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Patna, Bihar" className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6C655B]">Plan</label>
                  <select value={plan} onChange={(e) => setPlan(e.target.value)} className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm">
                    <option value="Starter">Starter</option>
                    <option value="Growth">Growth</option>
                    <option value="Pro">Pro</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6C655B]">Tables</label>
                  <input type="number" value={tables} onChange={(e) => setTables(e.target.value)} className="w-full rounded-xl border border-[#292724]/15 bg-[#F5EBDD] px-3.5 py-2.5 text-sm" />
                </div>
              </div>
              <Button type="submit" variant="accent">Add Restaurant</Button>
            </form>
          </Card>
        )}

        {activeTab === 'plans' && (
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { name: 'Starter', desc: 'Menu, QR tables, and basic orders.' },
              { name: 'Growth', desc: 'Kitchen screen, staff roles, and stock list.' },
              { name: 'Pro', desc: 'Custom branding, multiple branches, and reports.' },
            ].map((p) => (
              <Card key={p.name} className="p-6">
                <h3 className="font-display text-lg font-bold text-[#292724]">{p.name}</h3>
                <p className="mt-2 text-sm text-[#6C655B]">{p.desc}</p>
                <Badge tone="slate" className="mt-4">Pricing editable</Badge>
              </Card>
            ))}
          </div>
        )}

        {activeTab === 'payments' && (
          <Card className="p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 text-[#254638]" />
              <div>
                <h2 className="font-display text-base font-bold text-[#292724]">Payments (Not Connected)</h2>
                <p className="mt-1 text-sm text-[#6C655B]">
                  Real online payments are not connected yet. No fake payment transactions are shown.
                </p>
              </div>
            </div>
          </Card>
        )}

        {activeTab === 'reports' && (
          <Card className="p-6">
            <h2 className="font-display text-base font-bold text-[#292724]">Reports (Demo Summary)</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-[#F5EBDD] p-4">
                <p className="text-xs text-[#6C655B]">Total Restaurants</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#292724]">{restaurants.length}</p>
              </div>
              <div className="rounded-xl bg-[#F5EBDD] p-4">
                <p className="text-xs text-[#6C655B]">Total Configured Tables</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#292724]">
                  {restaurants.reduce((s, r) => s + (r.tables || 0), 0)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F5EBDD] p-4">
                <p className="text-xs text-[#6C655B]">Live Billing</p>
                <p className="mt-1 font-display text-lg font-bold text-[#254638]">Setup Pending</p>
              </div>
            </div>
          </Card>
        )}

        {activeTab === 'settings' && (
          <div className="grid gap-5 md:grid-cols-2">
            {[
              { title: 'Online Payments', desc: 'Not connected yet. Connect a payment provider on the server before accepting live payments.' },
              { title: 'WhatsApp Messages', desc: 'Not connected yet. Add official WhatsApp credentials on the server later.' },
            ].map((item) => (
              <Card key={item.title} className="p-6">
                <h3 className="font-display text-base font-bold text-[#292724]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-[#6C655B]">{item.desc}</p>
                <Badge tone="slate" className="mt-3">Not Connected</Badge>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
