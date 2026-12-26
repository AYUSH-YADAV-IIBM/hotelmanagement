import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';

/**
 * Sticky bottom cart summary shown whenever items are in the cart.
 * Automatically clears / hides on /cart, /order-success, and staff dashboards.
 */
export function StickyCartBar() {
  const { totalCount, totalAmount } = useCart();
  const { pathname } = useLocation();

  if (totalCount === 0) return null;
  if (
    pathname.startsWith('/cart') ||
    pathname.startsWith('/order-success') ||
    pathname.startsWith('/owner') ||
    pathname.startsWith('/kitchen') ||
    pathname.startsWith('/admin')
  ) {
    return null;
  }

  return (
    <div className="fixed right-0 bottom-16 left-0 z-30 px-4 md:bottom-5">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-4 rounded-2xl border border-[#C87932]/50 bg-[#254638] px-4 py-3 text-[#F5EBDD] shadow-[0_14px_34px_rgba(37,70,56,0.35)]">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C87932] text-white">
            <ShoppingBag className="h-4.5 w-4.5" />
          </span>
          <div className="leading-tight">
            <p className="text-xs font-medium text-[#F5EBDD]/80">
              {totalCount} item{totalCount > 1 ? 's' : ''} in cart
            </p>
            <p className="font-sans text-base font-bold text-white">
              {formatCurrency(totalAmount, 'INR')}
            </p>
          </div>
        </div>

        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5EBDD] px-4 py-2 text-xs font-bold text-[#254638] transition hover:bg-white"
        >
          Checkout
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
