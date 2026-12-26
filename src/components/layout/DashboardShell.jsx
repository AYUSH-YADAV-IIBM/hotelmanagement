import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Menu,
  X,
  ArrowLeft,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  UserCircle2,
} from 'lucide-react';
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
  const [collapsed, setCollapsed] = useState(false);
  const { user, signOut } = useAuth();
  const isDark = theme === 'dark';

  const activeNav = navItems.find((item) => item.id === activeTab);

  return (
    <div
      className={`flex min-h-screen font-sans ${
        isDark ? 'bg-[#1C1B19] text-[#F5EBDD]' : 'bg-[#F5EBDD] text-[#292724]'
      }`}
    >
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar (collapsible on desktop, slide-over drawer on mobile) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col transition-all duration-200 lg:static lg:translate-x-0 ${
          collapsed ? 'lg:w-[76px]' : 'w-64'
        } ${
          isDark
            ? 'border-r border-white/10 bg-[#252320] text-[#F5EBDD]'
            : 'bg-[#254638] text-[#F5EBDD]'
        } ${sidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
          {!collapsed ? (
            <BrandLogo dark platform={platform} />
          ) : (
            <Link
              to="/"
              title="Nirmal Sweets & Namkeen"
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-full border border-[#C87932]/60 bg-[#C87932]/15 font-display text-base font-bold text-[#F5EBDD]"
            >
              N
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-[#F5EBDD]/75 hover:text-white lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className={`flex items-center px-4 py-3 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          {!collapsed && (
            <Badge className="border border-[#C87932]/40 bg-[#C87932]/15 text-[#F5EBDD]">
              {roleLabel}
            </Badge>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-7 w-7 items-center justify-center rounded-md text-[#F5EBDD]/70 transition hover:bg-white/10 hover:text-white lg:flex cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? item.label : undefined}
                onClick={() => {
                  onTabChange(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-200 cursor-pointer ${
                  collapsed ? 'justify-center px-2' : ''
                } ${
                  isActive
                    ? 'bg-[#C87932] text-white shadow-xs'
                    : 'text-[#F5EBDD]/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-3">
          {user && !collapsed && (
            <div className="mb-1 flex items-center gap-2 rounded-lg bg-white/8 px-2.5 py-2 text-[11px] text-[#F5EBDD]/85">
              <UserCircle2 className="h-4 w-4 shrink-0 text-[#C87932]" />
              <span className="truncate">{user.email}</span>
            </div>
          )}
          {user && (
            <button
              type="button"
              onClick={signOut}
              title={collapsed ? 'Sign Out' : undefined}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#F5EBDD]/80 transition hover:bg-[#B91C1C]/30 hover:text-white cursor-pointer ${
                collapsed ? 'justify-center' : ''
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Sign Out</span>}
            </button>
          )}
          <Link
            to="/"
            title={collapsed ? 'Back to Website' : undefined}
            className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#F5EBDD]/75 transition hover:bg-white/10 hover:text-white ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Back to Website</span>}
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`sticky top-0 z-30 flex items-center justify-between gap-4 border-b px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8 ${
            isDark
              ? 'border-white/10 bg-[#252320]/95 text-[#F5EBDD]'
              : 'border-[#542D26]/12 bg-white/95 text-[#292724]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border lg:hidden cursor-pointer ${
                isDark ? 'border-white/15 text-[#F5EBDD]' : 'border-[#542D26]/20 text-[#292724]'
              }`}
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p
                className={`text-[11px] font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#C87932]' : 'text-[#6C655B]'
                }`}
              >
                {roleLabel}
              </p>
              <h1
                className={`truncate font-display text-lg font-semibold leading-tight sm:text-xl ${
                  isDark ? 'text-[#F5EBDD]' : 'text-[#292724]'
                }`}
              >
                {activeNav?.label || roleLabel}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">{headerRight}</div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
