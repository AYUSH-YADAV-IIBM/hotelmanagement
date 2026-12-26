import { Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTenant } from '../../context/TenantContext';

export function BrandLogo({ dark = false, to = '/', platform = false }) {
  const { tenant } = useTenant();

  if (platform) {
    return (
      <Link to={to} className="inline-flex items-center gap-2.5 group">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C87932] text-white">
          <Flame className="h-4.5 w-4.5" />
        </span>
        <span className="flex flex-col leading-tight">
          <span
            className={`font-sans text-sm font-bold tracking-wide sm:text-base ${
              dark ? 'text-[#F5EBDD]' : 'text-[#292724]'
            }`}
          >
            FOOD<span className="text-[#C87932]">CRAFT</span>
          </span>
          <span
            className={`text-[10px] font-medium uppercase tracking-widest ${
              dark ? 'text-[#F5EBDD]/60' : 'text-[#6C655B]'
            }`}
          >
            SaaS Platform
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link to={to} className="inline-flex items-center gap-3 group">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-display text-base font-bold ${
          dark
            ? 'border-[#C87932]/60 bg-[#C87932]/15 text-[#F5EBDD]'
            : 'border-[#542D26]/20 bg-[#254638] text-[#F5EBDD]'
        }`}
      >
        N
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={`font-display text-base font-semibold tracking-tight sm:text-lg ${
            dark ? 'text-[#F5EBDD]' : 'text-[#292724]'
          }`}
        >
          {tenant.name}
        </span>
        <span className="wh-heritage-group inline-flex flex-wrap items-center gap-x-1.5 text-[10px] leading-tight sm:text-[11px]">
          <span className="wh-heritage-year font-semibold uppercase tracking-[0.08em]">
            Since 1989
          </span>
          <span aria-hidden="true" className="text-[#C87932]/60">—</span>
          <span
            className={`font-display italic ${
              dark ? 'text-[#F5EBDD]/78' : 'text-[#6C655B]'
            }`}
          >
            A Taste of Tradition
          </span>
        </span>
      </span>
    </Link>
  );
}
