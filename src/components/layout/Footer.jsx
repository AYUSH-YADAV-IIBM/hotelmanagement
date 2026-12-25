import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useTenant } from '../../context/TenantContext';

export function Footer() {
  const { tenant } = useTenant();

  return (
    <footer className="border-t border-[#542D26]/15 bg-[#254638] text-[#F5EBDD]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo dark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#F5EBDD]/75">
              {tenant.established} — A Taste of Tradition. {tenant.editableInfo.tagline}
            </p>
            <p className="mt-4 inline-flex items-start gap-2 text-xs text-[#F5EBDD]/70">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C87932]" />
              <span>{tenant.editableInfo.address}</span>
            </p>
          </div>
          <div className="md:col-span-4">
            <h4 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#C87932]">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F5EBDD]/80">
              <li><Link to="/" className="transition hover:text-white">Home</Link></li>
              <li><Link to="/menu" className="transition hover:text-white">Menu</Link></li>
              <li><Link to="/cart" className="transition hover:text-white">My Cart</Link></li>
              <li><Link to="/orders" className="transition hover:text-white">My Orders</Link></li>
              <li><Link to="/contact" className="transition hover:text-white">Contact</Link></li>
            </ul>
          </div>
          <div className="md:col-span-3">
            <h4 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#C87932]">
              Staff
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F5EBDD]/80">
              <li><Link to="/owner" className="transition hover:text-white">Owner Dashboard</Link></li>
              <li><Link to="/kitchen" className="transition hover:text-white">Kitchen Display</Link></li>
              <li><Link to="/qr?table=T-01" className="transition hover:text-white">QR Table Ordering</Link></li>
              <li><Link to="/admin" className="transition hover:text-white">Admin Portal</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-2 border-t border-[#F5EBDD]/15 pt-6 text-xs text-[#F5EBDD]/60 sm:flex-row sm:items-center">
          <span>© 2026 {tenant.name} · {tenant.established} — A Taste of Tradition</span>
          <span>Demo preview — sample items &amp; prices are placeholder data</span>
        </div>
      </div>
    </footer>
  );
}
