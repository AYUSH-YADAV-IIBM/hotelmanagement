import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  ShoppingBag,
  QrCode,
  Home,
  UtensilsCrossed,
  MapPin,
  Package,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';

const NAV_LINKS = [
  { label: 'Menu', to: '/menu' },
  { label: 'Orders', to: '/orders' },
  { label: 'Track Order', to: '/track-order' },
  { label: 'Contact', to: '/contact' },
];

const MOBILE_BOTTOM_LINKS = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'Menu', to: '/menu', icon: UtensilsCrossed },
  { label: 'Scan QR', to: '/scan', icon: QrCode },
  { label: 'Track', to: '/track-order', icon: MapPin },
  { label: 'Cart', to: '/cart', icon: ShoppingBag },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { totalCount, totalAmount } = useCart();

  return (
    <>
      {/* 1. Top Announcement Bar */}
      <div className="bg-[#254638] px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-[#F5EBDD] sm:text-xs">
        <span className="wh-heritage-group inline-flex flex-wrap items-center justify-center gap-x-2">
          <span className="wh-heritage-year font-semibold uppercase tracking-[0.12em]">
            Since 1989
          </span>
          <span aria-hidden="true" className="wh-heritage-sep inline-block h-[1px] w-4 rounded-full" />
          <span className="font-display italic text-[#F5EBDD]/90">A Taste of Tradition</span>
          <span aria-hidden="true" className="hidden text-[#C87932]/60 sm:inline">·</span>
          <span className="text-[#F5EBDD]/85">
            Dine In &amp; Counter Pickup Only (No Home Delivery)
          </span>
        </span>
      </div>

      {/* 2. Main Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[#542D26]/12 bg-[#F5EBDD]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  data-active={active}
                  className={`wh-nav-link inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-300 ${
                    active ? 'text-[#254638]' : 'text-[#542D26]/85 hover:text-[#254638]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            <Link
              to="/scan"
              className={`ml-1.5 inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-200 ${
                pathname === '/scan' || pathname === '/qr'
                  ? 'border-[#254638] bg-[#254638] text-[#F5EBDD]'
                  : 'border-[#254638]/30 bg-white text-[#254638] hover:bg-[#254638] hover:text-[#F5EBDD]'
              }`}
            >
              <QrCode className="h-3.5 w-3.5 shrink-0" />
              <span>Scan QR</span>
            </Link>

            <Link
              to="/cart"
              className="ml-1.5 inline-flex items-center gap-2 rounded-lg bg-[#254638] px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-[#F5EBDD] shadow-xs transition hover:bg-[#1B3429]"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span>
                {totalCount > 0
                  ? `${totalCount} · ${formatCurrency(totalAmount, 'INR')}`
                  : 'Cart'}
              </span>
            </Link>
          </nav>

          {/* Compact mobile header controls */}
          <div className="flex items-center gap-2 md:hidden">
            <Link
              to="/cart"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#254638]/25 bg-white text-[#254638]"
              aria-label="My Cart"
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              {totalCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#C87932] px-1 text-[10px] font-bold text-white">
                  {totalCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Open menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#292724] hover:bg-[#542D26]/8 cursor-pointer"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-[#542D26]/12 bg-[#F5EBDD] px-4 py-3 md:hidden fc-fade-up">
            <div className="flex flex-col gap-1">
              <Link
                to="/"
                onClick={() => setOpen(false)}
                className="rounded-lg px-4 py-2.5 text-sm font-medium text-[#292724] hover:bg-[#542D26]/8"
              >
                Home
              </Link>
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setOpen(false)}
                  className={`rounded-lg px-4 py-2.5 text-sm font-medium ${
                    pathname === link.to
                      ? 'bg-[#254638] text-[#F5EBDD]'
                      : 'text-[#292724] hover:bg-[#542D26]/8'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/scan"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#254638] px-4 py-2.5 text-sm font-semibold text-[#F5EBDD]"
              >
                <QrCode className="h-4 w-4" />
                Scan Table QR Code
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Sticky Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#542D26]/15 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5">
          {MOBILE_BOTTOM_LINKS.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? pathname === '/'
                : pathname.startsWith(item.to) ||
                  (item.to === '/scan' && pathname.startsWith('/qr'));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition ${
                  active ? 'text-[#254638]' : 'text-[#6C655B]'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 ${active ? 'text-[#254638]' : 'text-[#6C655B]'}`} />
                <span>{item.label}</span>
                {item.to === '/cart' && totalCount > 0 && (
                  <span className="absolute top-1 right-3 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C87932] px-1 text-[9px] font-bold text-white">
                    {totalCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
