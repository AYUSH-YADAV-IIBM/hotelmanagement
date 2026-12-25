import { cn } from '../../utils/format';

const TONES = {
  green: 'bg-[#254638]/10 text-[#254638]',
  saffron: 'bg-[#C87932]/14 text-[#8C4E18]',
  gold: 'bg-[#C87932]/14 text-[#8C4E18]',
  brown: 'bg-[#542D26]/10 text-[#542D26]',
  orange: 'bg-[#C87932]/14 text-[#8C4E18]',
  red: 'bg-[#B91C1C]/12 text-[#991B1B]',
  navy: 'bg-[#292724]/10 text-[#292724]',
  emerald: 'bg-[#254638]/12 text-[#254638]',
  amber: 'bg-[#C87932]/16 text-[#7D4412]',
  rose: 'bg-[#B91C1C]/12 text-[#991B1B]',
  slate: 'bg-[#542D26]/8 text-[#6C655B]',
};

export function Badge({ children, tone = 'green', className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        TONES[tone] || TONES.green,
        className
      )}
    >
      {children}
    </span>
  );
}
