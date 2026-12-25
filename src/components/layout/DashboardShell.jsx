import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowLeft, LogOut } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Badge } from '../ui/Badge';
import { useAuth } from '../../context/AuthContext';

export function DashboardShell({
  roleLabel,
  navItems,
  activeTab,
  onTabChange,
  children,
  headerRight,
  platform = false,
  theme = 'light',
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, signOut } = useAuth();
  const isDark = theme === 'dark';

  return (
    <div className={`flex min-h-screen ${isDark ? 'bg-[#1C1B19] text-[#F5EBDD]' : 'bg-[#F5EBDD] text-[#292724]'}`}>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          isDark
            ? 'border-r border-white/10 bg-[#252320] text-[#F5EBDD]'
            : 'bg-[#254638] text-[#F5EBDD]'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <BrandLogo dark platform={platform} />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-[#F5EBDD]/70 hover:text-white lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-3">
          <Badge className="border border-[#C87932]/40 bg-[#C87932]/15 text-[#F5EBDD]">
            {roleLabel}
          </Badge>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-[#C87932] text-white'
                    : 'text-[#F5EBDD]/78 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-4">
          {user && (
            <button
              type="button"
              onClick={signOut}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-[#F5EBDD]/80 transition hover:bg-[#B91C1C]/30 hover:text-white cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-[#F5EBDD]/75 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Website
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`sticky top-0 z-30 flex items-center justify-between gap-4 border-b px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8 ${
            isDark
              ? 'border-white/10 bg-[#252320]/95 text-[#F5EBDD]'
              : 'border-[#542D26]/12 bg-[#F5EBDD]/95 text-[#292724]'
          }`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className={`flex h-9 w-9 items-center justify-center rounded-lg border lg:hidden cursor-pointer ${
                isDark ? 'border-white/15 text-[#F5EBDD]' : 'border-[#542D26]/20 text-[#292724]'
              }`}
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-xl font-semibold sm:text-2xl">
              {navItems.find((i) => i.id === activeTab)?.label || roleLabel}
            </h1>
          </div>
          <div className="flex items-center gap-2">{headerRight}</div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 fc-fade-up">{children}</main>
      </div>
    </div>
  );
}
