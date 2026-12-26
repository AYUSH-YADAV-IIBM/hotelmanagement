import { useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  Users,
  CreditCard,
  Wallet,
  BarChart3,
  Settings,
  KeyRound,
  ShieldCheck,
  Search,
  AlertCircle,
  Check,
} from 'lucide-react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AccountSettingsPanel } from '../../components/auth/AccountSettingsPanel';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../utils/format';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'restaurants', label: 'Restaurants', icon: Building2 },
  { id: 'add-restaurant', label: 'Add Restaurant', icon: PlusCircle },
  { id: 'users', label: 'Users & Roles', icon: Users },
  { id: 'plans', label: 'Subscriptions', icon: CreditCard },
  { id: 'payments', label: 'Payments', icon: Wallet },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'audit', label: 'Activity Logs', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'account', label: 'Account', icon: KeyRound },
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
      headerRight={<Badge tone="green">Platform Admin</Badge>}
    >
      <div className="space-y-6">
        {(activeTab === 'dashboard' || activeTab === 'restaurants') && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard label="Restaurants" value={restaurants.length} trend="Separate menus & data" icon={Building2} tone="green" />
              <StatCard label="Subscription Plans" value="3" trend="Starter, Growth, Pro" icon={CreditCard} tone="saffron" />
              <StatCard label="Live Payments" value="Not Live" trend="Gateway not connected" icon={Wallet} tone="brown" />
            </div>

            <Card className="overflow-hidden border-[#542D26]/10 bg-white">
              <div className="flex flex-col justify-between gap-3 border-b border-[#542D26]/10 px-6 py-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#292724]">Restaurants</h2>
                  <p className="text-xs text-[#6C655B]">Manage registered restaurant workspaces.</p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C655B]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search restaurants..."
                    className="w-full rounded-lg border border-[#542D26]/15 bg-[#F5EBDD]/60 py-2 pr-3 pl-9 text-sm focus:border-[#254638] focus:outline-none"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F5EBDD]/70 text-xs font-semibold uppercase tracking-wider text-[#542D26]">
                    <tr>
                      <th className="px-6 py-3">Restaurant</th>
                      <th className="px-6 py-3">Plan</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Tables</th>
                      <th className="px-6 py-3 text-right">Monthly Fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#542D26]/10">
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-10 text-center text-sm text-[#6C655B]">
                          No restaurants match your search.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((t) => (
                        <tr key={t.id} className="transition hover:bg-[#F5EBDD]/40">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-[#292724]">{t.name}</p>
                            <p className="text-xs text-[#6C655B]">{t.location}</p>
                          </td>
                          <td className="px-6 py-4"><Badge tone="green">{t.plan}</Badge></td>
                          <td className="px-6 py-4"><Badge tone={t.status === 'Active' ? 'emerald' : 'saffron'}>{t.status}</Badge></td>
                          <td className="px-6 py-4 tabular-nums text-[#542D26]">{t.tables}</td>
                          <td className="px-6 py-4 text-right font-semibold tabular-nums text-[#292724]">
                            {t.mrr ? formatCurrency(t.mrr, 'INR') : 'Demo'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}

        {activeTab === 'add-restaurant' && (
          <Card className="max-w-xl bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-[#292724]">Add Restaurant (Demo)</h2>
            <p className="mt-1 text-sm text-[#6C655B]">
              Adds a separate restaurant entry to the local preview list.
            </p>
            {addedMsg && <Badge tone="emerald" className="mt-3"><Check className="h-3.5 w-3.5" /> Added</Badge>}
            <form onSubmit={handleAdd} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#542D26]">Restaurant Name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Royal Mithai House" className="w-full rounded-lg border border-[#542D26]/20 bg-[#F5EBDD]/50 px-3.5 py-2.5 text-sm focus:border-[#254638] focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#542D26]">City / Location</label>
                <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Patna, Bihar" className="w-full rounded-lg border border-[#542D26]/20 bg-[#F5EBDD]/50 px-3.5 py-2.5 text-sm focus:border-[#254638] focus:outline-none" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#542D26]">Plan</label>
                  <select value={plan} onChange={(e) => setPlan(e.target.value)} className="w-full rounded-lg border border-[#542D26]/20 bg-[#F5EBDD]/50 px-3.5 py-2.5 text-sm focus:border-[#254638] focus:outline-none">
                    <option value="Starter">Starter</option>
                    <option value="Growth">Growth</option>
                    <option value="Pro">Pro</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#542D26]">Tables</label>
                  <input type="number" min="1" value={tables} onChange={(e) => setTables(e.target.value)} className="w-full rounded-lg border border-[#542D26]/20 bg-[#F5EBDD]/50 px-3.5 py-2.5 text-sm focus:border-[#254638] focus:outline-none" />
                </div>
              </div>
              <Button type="submit" variant="primary">Add Restaurant</Button>
            </form>
          </Card>
        )}

        {activeTab === 'users' && (
          <Card className="bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-[#292724]">Users &amp; Role Access</h2>
            <p className="mt-1 text-sm text-[#6C655B]">
              Accounts and roles are enforced securely by Supabase Auth and PostgreSQL Row Level Security. Creating or inviting new users requires server-side admin access (Supabase Dashboard or Edge Function).
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {[
                { role: 'Super Admin', portal: '/admin', desc: 'Full platform access across restaurants, plans, and audit logs.' },
                { role: 'Restaurant Owner', portal: '/owner', desc: 'Full management for their assigned restaurant only.' },
                { role: 'Kitchen Admin', portal: '/kitchen', desc: 'Kitchen orders, ticket printing, and status updates only.' },
              ].map((item) => (
                <div key={item.role} className="rounded-xl border border-[#542D26]/12 bg-[#F5EBDD]/50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#292724]">{item.role}</p>
                    <Badge tone="green">{item.portal}</Badge>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#6C655B]">{item.desc}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {activeTab === 'plans' && (
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { name: 'Starter', desc: 'Menu, QR tables, and Counter Pickup orders.' },
              { name: 'Growth', desc: 'Kitchen display, staff roles, stock, and CRM.' },
              { name: 'Pro', desc: 'Custom branding, multiple branches, and reports.' },
            ].map((p) => (
              <Card key={p.name} className="bg-white p-6">
                <h3 className="font-display text-lg font-semibold text-[#292724]">{p.name}</h3>
                <p className="mt-2 text-sm text-[#6C655B]">{p.desc}</p>
                <Badge tone="saffron" className="mt-4">Pricing Editable</Badge>
              </Card>
            ))}
          </div>
        )}

        {activeTab === 'payments' && (
          <Card className="bg-white p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 text-[#254638]" />
              <div>
                <h2 className="font-display text-base font-semibold text-[#292724]">Payments (Not Connected)</h2>
                <p className="mt-1 text-sm text-[#6C655B]">
                  Live online payments are not connected yet. No fake payment records are shown.
                </p>
              </div>
            </div>
          </Card>
        )}

        {activeTab === 'reports' && (
          <Card className="bg-white p-6">
            <h2 className="font-display text-base font-semibold text-[#292724]">Reports Summary</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[#542D26]/10 bg-[#F5EBDD]/60 p-4">
                <p className="text-xs font-medium text-[#6C655B]">Total Restaurants</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-[#292724]">{restaurants.length}</p>
              </div>
              <div className="rounded-xl border border-[#542D26]/10 bg-[#F5EBDD]/60 p-4">
                <p className="text-xs font-medium text-[#6C655B]">Configured Tables</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-[#292724]">
                  {restaurants.reduce((s, r) => s + (r.tables || 0), 0)}
                </p>
              </div>
              <div className="rounded-xl border border-[#542D26]/10 bg-[#F5EBDD]/60 p-4">
                <p className="text-xs font-medium text-[#6C655B]">Live Billing</p>
                <p className="mt-1 text-lg font-bold text-[#254638]">Not Connected</p>
              </div>
            </div>
          </Card>
        )}

        {activeTab === 'audit' && (
          <Card className="bg-white p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#254638]/10 text-[#254638]">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-[#292724]">Platform Activity Logs</h2>
                <p className="mt-1 text-sm text-[#6C655B]">
                  Immutable audit logging (`foodcraft_audit_logs`) and server-side cancellation RPC are prepared in migration `005` and awaiting approval before execution.
                </p>
                <Badge tone="saffron" className="mt-3">Migration 005 Pending Approval</Badge>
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
              <Card key={item.title} className="bg-white p-6">
                <h3 className="font-display text-base font-semibold text-[#292724]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-[#6C655B]">{item.desc}</p>
                <Badge tone="slate" className="mt-3">Not Connected</Badge>
              </Card>
            ))}
          </div>
        )}

        {activeTab === 'account' && (
          <AccountSettingsPanel roleLabel="Super Admin" />
        )}
      </div>
    </DashboardShell>
  );
}
