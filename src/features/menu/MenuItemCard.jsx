import { Plus, CheckCircle2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { TiltCard } from '../../components/ui/TiltCard';
import { formatCurrency } from '../../utils/format';

const FALLBACK_IMAGES = {
  sweets: '/images/thali-hero.jpg',
  namkeen: '/images/thali-hero.jpg',
  bakery: '/images/dish-pasta.jpg',
  'fast-food': '/images/dish-burger.jpg',
  drinks: '/images/dish-bowl.jpg',
};

export function resolveProductImage(item) {
  const img = item?.image || '';
  if (
    !img ||
    img.includes('/images/nirmal/interior.jpg') ||
    img.includes('/images/nirmal/food-showcase.jpg')
  ) {
    return FALLBACK_IMAGES[item?.categoryId] || '/images/thali-hero.jpg';
  }
  return img;
}

export function MenuItemCard({ item, onSelect }) {
  const available = item.available !== false;
  const imgSrc = resolveProductImage(item);

  return (
    <TiltCard maxTilt={3} className="h-full">
      <Card
        hover
        className="group flex h-full flex-col overflow-hidden border-[#542D26]/12 bg-white"
      >
        <div
          onClick={() => available && onSelect(item)}
          className="relative aspect-[4/3] overflow-hidden bg-[#EDE0CE] cursor-pointer"
        >
          <img
            src={imgSrc}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="wh-product-price absolute top-2.5 right-2.5 rounded-lg bg-[#254638] px-2.5 py-1 text-[#F5EBDD] shadow-sm">
            {formatCurrency(item.price, 'INR')}
          </span>
          {item.dietary?.length > 0 && (
            <div className="absolute bottom-2 left-2 hidden flex-wrap gap-1 sm:flex">
              {item.dietary.slice(0, 1).map((tag) => (
                <Badge
                  key={tag}
                  tone={tag.includes('Demo') ? 'saffron' : 'green'}
                  className="bg-[#F5EBDD]/95 shadow-xs backdrop-blur-xs"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <div className="flex-1">
            <h3 className="wh-product-name text-[#292724]">
              {item.name}
            </h3>
            {item.unitLabel && (
              <p className="mt-1 text-xs font-medium text-[#C87932]">
                {item.unitLabel}
              </p>
            )}
            <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#542D26]/80">
              {item.description}
            </p>
          </div>

          <div className="mt-3 flex flex-col gap-2.5 border-t border-[#542D26]/10 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  available ? 'text-[#254638]' : 'text-[#B91C1C]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {available ? 'Available' : 'Unavailable'}
              </span>
              {item.prepMinutes ? (
                <span className="text-[#6C655B]">{item.prepMinutes} min</span>
              ) : null}
            </div>

            <button
              type="button"
              disabled={!available}
              onClick={() => onSelect(item)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#254638] px-3 py-2.5 font-sans text-sm font-semibold text-[#F5EBDD] transition hover:bg-[#1B3429] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add to Cart
            </button>
          </div>
        </div>
      </Card>
    </TiltCard>
  );
}
