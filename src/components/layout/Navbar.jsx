import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ShoppingBag, QrCode } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useCart } from '../../context/CartContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Menu', to: '/menu' },
  { label: 'My Cart', to: '/cart' },
  { label: 'My Orders', to: '/orders' },
  { label: 'Track Order', to: '/track-order' },
  { label: 'Contact', to: '/contact' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { totalCount } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-[#542D26]/12 bg-[#F5EBDD]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                  active
                    ? 'text-[#254638]'
                    : 'text-[#542D26]/80 hover:text-[#254638]'
                }`}
              >
                {link.to === '/cart' && <ShoppingBag className="h-4 w-4" />}
                {link.label}
                {link.to === '/cart' && totalCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-[#254638] px-1.5 py-0.5 text-[10px] font-bold text-[#F5EBDD]">
                    {totalCount}
                  </span>
                )}
                {active && (
                  <span className="absolute right-3 bottom-0.5 left-3 h-0.5 rounded-full bg-[#254638]" />
                )}
              </Link>
            );
          })}

          <Link
            to="/scan"
            className={`ml-2 inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-200 ${
              pathname === '/scan' || pathname === '/qr'
                ? 'border-[#254638] bg-[#254638] text-[#F5EBDD]'
                : 'border-[#254638]/30 bg-white text-[#254638] hover:bg-[#254638] hover:text-[#F5EBDD]'
            }`}
          >
            <QrCode className="h-3.5 w-3.5 shrink-0" />
            <span>Scan QR Code</span>
          </Link>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/scan"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#254638]/25 bg-white text-[#254638]"
            aria-label="Scan QR Code"
          >
            <QrCode className="h-4.5 w-4.5" />
          </Link>
          <Link
            to="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#542D26]/15 bg-white text-[#292724]"
            aria-label="My Cart"
          >
            <ShoppingBag className="h-4.5 w-4.5" />
            {totalCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#254638] px-1 text-[10px] font-bold text-[#F5EBDD]">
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
                {link.to === '/cart' && totalCount > 0 ? ` (${totalCount})` : ''}
              </Link>
            ))}
            <Link
              to="/scan"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#254638] px-4 py-2.5 text-sm font-semibold text-[#F5EBDD]"
            >
              <QrCode className="h-4 w-4" />
              Scan QR Code
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
