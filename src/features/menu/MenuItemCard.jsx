import { Clock, Plus } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { TiltCard } from '../../components/ui/TiltCard';
import { PhotoSlot } from '../../components/ui/PhotoSlot';
import { formatCurrency } from '../../utils/format';

export function MenuItemCard({ item, onSelect }) {
  return (
    <TiltCard maxTilt={4} className="h-full">
      <Card hover className="group flex h-full flex-col overflow-hidden">
        <div className="relative h-48 overflow-hidden bg-[#EDE0CE]">
          <PhotoSlot
            src={item.image}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            label={item.name}
            hint="Sample demo item"
          />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {item.dietary.map((tag) => (
              <Badge
                key={tag}
                tone={tag === 'Demo Item' || tag === 'Demo' ? 'saffron' : 'green'}
                className="bg-[#F5EBDD]/95 shadow-xs backdrop-blur-sm"
              >
                {tag}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold leading-snug text-[#292724]">
                {item.name}
              </h3>
              {item.unitLabel && (
                <p className="text-xs font-medium text-[#6C655B]">{item.unitLabel}</p>
              )}
            </div>
            <span className="shrink-0 font-sans text-base font-semibold text-[#C87932]">
              {formatCurrency(item.price, 'INR')}
            </span>
          </div>

          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-[#6C655B]">
            {item.description}
          </p>

          <div className="mt-5 flex items-center justify-between border-t border-[#542D26]/10 pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6C655B]">
              <Clock className="h-3.5 w-3.5 text-[#C87932]" />
              {item.prepMinutes} min · {item.station}
            </span>
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#254638] px-3.5 py-2 text-xs font-semibold text-[#F5EBDD] transition hover:bg-[#1B3429] active:scale-[0.98] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>
      </Card>
    </TiltCard>
  );
}
