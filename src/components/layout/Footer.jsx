import { Link } from 'react-router-dom';
import { MapPin, Clock, Phone, Store, ArrowRight } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { HeritageTagline } from '../ui/HeritageTagline';
import { useTenant } from '../../context/TenantContext';

const EXPLORE_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Menu', to: '/menu' },
  { label: 'My Cart', to: '/cart' },
  { label: 'My Orders', to: '/orders' },
  { label: 'Track Order', to: '/track-order' },
  { label: 'Contact', to: '/contact' },
];

const STAFF_LINKS = [
  { label: 'Scan Table QR', to: '/scan' },
  { label: 'QR Table Ordering', to: '/qr?table=T-01' },
  { label: 'Owner Dashboard', to: '/owner' },
  { label: 'Kitchen Display', to: '/kitchen' },
  { label: 'Admin Portal', to: '/admin' },
];

export function Footer() {
  const { tenant } = useTenant();
  const { editableInfo } = tenant;

  return (
    <footer className="border-t-2 border-[#C87932]/40 bg-[#254638] text-[#F5EBDD]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Prominent Heritage Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#F5EBDD]/15 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="font-display text-2xl font-semibold tracking-tight text-[#F5EBDD] sm:text-3xl">
              {tenant.name}
            </p>
            <div className="mt-2">
              <HeritageTagline dark size="md" />
            </div>
          </div>
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-[#C87932]/40 bg-[#C87932]/12 px-3.5 py-1.5 text-xs font-medium text-[#F5EBDD]">
            <Store className="h-3.5 w-3.5 text-[#C87932]" />
            Dine In &amp; Counter Pickup Only
          </p>
        </div>

        <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-4">
            <BrandLogo dark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#F5EBDD]/75">
              {editableInfo.tagline}
            </p>
            <div className="mt-4 h-[1px] w-16 bg-gradient-to-r from-[#C87932] to-transparent" />
          </div>

          {/* Explore */}
          <div className="lg:col-span-2">
            <h4 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F5EBDD]/80">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group inline-flex items-center gap-1.5 transition-all duration-300 hover:translate-x-1 hover:text-white"
                  >
                    <ArrowRight className="h-3 w-3 text-[#C87932] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Visit & Contact */}
          <div className="lg:col-span-3">
            <h4 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
              Visit &amp; Contact
            </h4>
            <dl className="mt-4 space-y-3 text-xs leading-relaxed text-[#F5EBDD]/80">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C87932]" />
                <dd>{editableInfo.address}</dd>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C87932]" />
                <dd>{editableInfo.operatingHours || 'Opening hours not added yet'}</dd>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C87932]" />
                <dd>{editableInfo.phone || 'Phone number not added yet'}</dd>
              </div>
            </dl>
          </div>

          {/* Staff & Ordering */}
          <div className="lg:col-span-3">
            <h4 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
              Ordering &amp; Staff
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F5EBDD]/80">
              {STAFF_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group inline-flex items-center gap-1.5 transition-all duration-300 hover:translate-x-1 hover:text-white"
                  >
                    <ArrowRight className="h-3 w-3 text-[#C87932] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-12 flex flex-col items-start justify-between gap-2 border-t border-[#F5EBDD]/15 pt-6 text-xs text-[#F5EBDD]/70 sm:flex-row sm:items-center">
          <span className="inline-flex flex-wrap items-center gap-x-1.5">
            <span>© 2026 {tenant.name}</span>
            <span aria-hidden="true" className="text-[#C87932]">·</span>
            <span className="wh-heritage-year font-semibold">Since 1989</span>
            <span aria-hidden="true" className="text-[#C87932]/70">—</span>
            <span className="font-display italic text-[#F5EBDD]/80">A Taste of Tradition</span>
          </span>
          <span className="text-[11px] text-[#F5EBDD]/55">
            Sample items &amp; INR prices are placeholder demo data
          </span>
        </div>
      </div>
    </footer>
  );
}
