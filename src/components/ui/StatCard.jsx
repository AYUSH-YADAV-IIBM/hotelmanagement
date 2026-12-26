import { Card } from './Card';
import { AnimatedCounter } from './AnimatedCounter';
import { cn } from '../../utils/format';

export function StatCard({ label, value, trend, icon: Icon, tone = 'green' }) {
  return (
    <Card className="border-[#542D26]/10 bg-white p-5 transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-sans text-xs font-semibold uppercase tracking-wider text-[#6C655B]">
            {label}
          </p>
          <p className="mt-2 font-sans text-2xl font-bold tracking-tight tabular-nums text-[#292724] sm:text-3xl">
            {typeof value === 'number' ? <AnimatedCounter value={value} /> : value}
          </p>
          {trend && (
            <p className="mt-1.5 font-sans text-xs text-[#6C655B]">{trend}</p>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
              (tone === 'green' || tone === 'emerald') && 'bg-[#254638]/10 text-[#254638]',
              (tone === 'saffron' || tone === 'gold' || tone === 'orange') && 'bg-[#C87932]/12 text-[#C87932]',
              (tone === 'navy' || tone === 'brown' || tone === 'red') && 'bg-[#542D26]/10 text-[#542D26]'
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </Card>
  );
}
