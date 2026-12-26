import { cn } from '../../utils/format';

const VARIANTS = {
  primary:
    'bg-[#254638] text-[#F5EBDD] hover:bg-[#1B3429] hover:-translate-y-[1px] shadow-[0_3px_10px_rgba(37,70,56,0.2)] hover:shadow-[0_8px_18px_rgba(37,70,56,0.26)] active:translate-y-0 active:scale-[0.985]',
  accent:
    'bg-[#254638] text-[#F5EBDD] hover:bg-[#1B3429] hover:-translate-y-[1px] shadow-[0_3px_10px_rgba(37,70,56,0.2)] hover:shadow-[0_8px_18px_rgba(37,70,56,0.26)] active:translate-y-0 active:scale-[0.985]',
  saffron:
    'bg-[#C87932] text-white hover:bg-[#B26825] hover:-translate-y-[1px] shadow-[0_3px_10px_rgba(200,121,50,0.24)] hover:shadow-[0_8px_18px_rgba(200,121,50,0.3)] active:translate-y-0 active:scale-[0.985]',
  gold:
    'bg-[#C87932] text-white hover:bg-[#B26825] hover:-translate-y-[1px] shadow-[0_3px_10px_rgba(200,121,50,0.24)] hover:shadow-[0_8px_18px_rgba(200,121,50,0.3)] active:translate-y-0 active:scale-[0.985]',
  outline:
    'border border-[#542D26]/25 text-[#292724] bg-transparent hover:-translate-y-[1px] hover:border-[#254638] hover:text-[#254638] active:translate-y-0 active:scale-[0.985]',
  ghost:
    'text-[#292724] hover:bg-[#254638]/8 hover:text-[#254638]',
  cream:
    'bg-white text-[#254638] border border-[#542D26]/12 hover:bg-[#F5EBDD] shadow-xs active:scale-[0.985]',
  dark:
    'bg-[#292724] text-[#F5EBDD] hover:bg-[#1C1B19] active:scale-[0.985]',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-sm rounded-lg',
  md: 'px-5 py-2.5 text-sm sm:text-[15px] rounded-lg',
  lg: 'px-6 py-3 text-[15px] sm:text-base rounded-lg',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-sans font-semibold transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
