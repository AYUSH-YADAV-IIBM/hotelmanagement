import { cn } from '../../utils/format';

export function Card({ children, className = '', hover = false }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-[#542D26]/10 bg-white shadow-[0_2px_10px_rgba(41,39,36,0.04)]',
        hover && 'transition-all duration-300 hover:-translate-y-0.5 hover:border-[#254638]/25 hover:shadow-[0_12px_28px_rgba(84,45,38,0.09)]',
        className
      )}
    >
      {children}
    </div>
  );
}
