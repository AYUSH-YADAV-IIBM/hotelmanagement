import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  MapPin,
  QrCode,
  Clock,
  Phone,
  Store,
  Sparkles,
  Tag,
  Copy,
  Check,
  Award,
  Flame,
  HeartHandshake,
  MessageSquareQuote,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { StickyCartBar } from '../../components/layout/StickyCartBar';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Reveal } from '../../components/ui/Reveal';
import { HeritageTagline } from '../../components/ui/HeritageTagline';
import { SplitLetters } from '../../components/ui/AnimatedText';
import { RestaurantMap } from '../../components/map/RestaurantMap';
import { MenuItemCard, resolveProductImage } from '../menu/MenuItemCard';
import { CustomizationModal } from '../menu/CustomizationModal';
import { useTenant } from '../../context/TenantContext';
import { useStore } from '../../context/StoreContext';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';

const CATEGORY_IMAGES = {
  sweets: '/images/thali-hero.jpg',
  namkeen: '/images/thali-hero.jpg',
  bakery: '/images/dish-pasta.jpg',
  'fast-food': '/images/dish-burger.jpg',
  drinks: '/images/dish-bowl.jpg',
};

export function LandingPage() {
  const { tenant } = useTenant();
  const { products, categories, coupons } = useStore();
  const { addItem } = useCart();
  const { editableInfo } = tenant;

  const [selectedItem, setSelectedItem] = useState(null);
  const [previewCat, setPreviewCat] = useState('all');
  const [copiedCode, setCopiedCode] = useState('');
  const [addedToast, setAddedToast] = useState('');

  const bestSellers = useMemo(() => {
    const prioritised = products.filter(
      (p) => p.categoryId === 'sweets' || p.categoryId === 'namkeen'
    );
    return (prioritised.length >= 4 ? prioritised : products).slice(0, 8);
  }, [products]);

  const previewItems = useMemo(() => {
    const list =
      previewCat === 'all'
        ? products
        : products.filter((p) => p.categoryId === previewCat);
    return list.slice(0, 8);
  }, [products, previewCat]);

  const activeCoupons = coupons.filter((c) => c.active);

  const handleAddToCart = (entry) => {
    addItem(entry);
    setAddedToast(`${entry.quantity}× ${entry.item.name} added to cart`);
    setTimeout(() => setAddedToast(''), 2400);
  };

  const handleCopyCoupon = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="min-h-screen bg-[#F5EBDD] pb-16 text-[#292724] md:pb-0">
      <Navbar />

      {/* Toast confirmation when item is added */}
      {addedToast && (
        <div className="fixed top-20 right-4 z-50 rounded-xl border border-[#C87932]/40 bg-[#254638] px-4 py-2.5 text-xs font-semibold text-[#F5EBDD] shadow-lg fc-fade-up">
          ✓ {addedToast}
        </div>
      )}

      {/* 3. Strong Food-Focused Ordering Hero */}
      <section className="border-b border-[#542D26]/10 bg-gradient-to-b from-[#EDE0CE]/60 to-[#F5EBDD]">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 md:py-12 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="min-w-0 lg:col-span-6 fc-fade-up">
            <div className="inline-flex items-center rounded-full border border-[#C87932]/35 bg-white px-4 py-1.5 shadow-xs">
              <HeritageTagline size="xs" />
            </div>

            <h1 className="wh-hero-title mt-3 font-bold text-[#292724]">
              <SplitLetters text="Order Your Favourite Sweets & Namkeen" baseDelay={60} stepDelay={18} />
            </h1>

            <p className="mt-3.5 max-w-lg text-[15px] leading-relaxed text-[#542D26] sm:text-base">
              Fresh flavours, traditional recipes, since 1989. Browse our menu, pick your items, and order for <strong>Dine In</strong> or <strong>Counter Pickup</strong>.
            </p>

            {/* Primary Shopping CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href="#best-sellers">
                <Button variant="primary" size="lg" className="px-7 text-sm font-bold tracking-wide">
                  ORDER NOW
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </a>
              <Link to="/menu">
                <Button variant="outline" size="lg" className="bg-white px-6 text-sm font-bold tracking-wide">
                  EXPLORE MENU
                </Button>
              </Link>
              <Link to="/scan">
                <Button variant="saffron" size="lg" className="px-5 text-sm font-semibold">
                  <QrCode className="h-4 w-4" />
                  Scan Table QR
                </Button>
              </Link>
            </div>

            {/* Trust Indicators */}
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#542D26]/12 pt-4 text-xs font-semibold text-[#254638]">
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-4 w-4 text-[#C87932]" />
                <span className="wh-heritage-year">Since 1989</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-[#C87932]" />
                Freshly Prepared
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HeartHandshake className="h-4 w-4 text-[#C87932]" />
                Traditional Taste
              </span>
            </div>
          </div>

          {/* Appetizing Food Hero Visual */}
          <div className="min-w-0 lg:col-span-6 fc-fade-up">
            <div className="relative overflow-hidden rounded-2xl border-2 border-[#C87932]/40 bg-white shadow-[0_18px_40px_rgba(84,45,38,0.16)]">
              <div className="aspect-[16/11] w-full overflow-hidden bg-[#EDE0CE]">
                <img
                  src="/images/thali-hero.jpg"
                  alt="Assorted Indian sweets and namkeen platter at Nirmal Sweets & Namkeen"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#254638] px-4 py-2.5 text-xs text-[#F5EBDD]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Store className="h-3.5 w-3.5 text-[#C87932]" />
                  Dine In &amp; Counter Pickup Only
                </span>
                <span className="font-semibold text-[#C87932]">No Home Delivery</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Popular Categories with Images */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C87932]">
              Shop by Category
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#292724] sm:text-3xl">
              Popular Categories
            </h2>
          </div>
          <Link
            to="/menu"
            className="text-xs font-semibold text-[#254638] hover:underline sm:text-sm"
          >
            View All →
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((cat, idx) => (
            <Reveal key={cat.id} delay={idx * 55}>
              <Link
                to={`/menu?category=${cat.id}`}
                className="group block overflow-hidden rounded-xl border border-[#542D26]/12 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#C87932]/60 hover:shadow-[0_12px_24px_rgba(84,45,38,0.1)]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EDE0CE]">
                  <img
                    src={CATEGORY_IMAGES[cat.id] || '/images/thali-hero.jpg'}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="px-3 py-2.5 text-center">
                  <p className="font-display text-sm font-semibold text-[#292724] transition-colors duration-300 group-hover:text-[#254638] sm:text-base">
                    {cat.name}
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5. Best-Selling Sweets & Namkeen — Live Shoppable Product Grid */}
      <section
        id="best-sellers"
        className="border-y border-[#542D26]/10 bg-white/80 py-12"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C87932]">
                Customer Favourites
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#292724] sm:text-3xl">
                Best-Selling Sweets &amp; Namkeen
              </h2>
            </div>
            <p className="text-[11px] text-[#6C655B]">
              Demo prices shown · Confirm at counter
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {bestSellers.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                onSelect={setSelectedItem}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Special Offers & Combos (Real Supabase Coupons) */}
      {activeCoupons.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#C87932]" />
            <h2 className="font-display text-2xl font-bold text-[#292724]">
              Special Offers &amp; Coupons
            </h2>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {activeCoupons.map((cp) => (
              <Card
                key={cp.id}
                className="flex flex-wrap items-center justify-between gap-4 border-[#C87932]/30 bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C87932]/65 hover:shadow-[0_12px_24px_rgba(200,121,50,0.12)]"
              >
                <div>
                  <Badge tone="saffron">
                    {cp.type === 'percent'
                      ? `${cp.value}% OFF`
                      : `${formatCurrency(cp.value, 'INR')} OFF`}
                  </Badge>
                  <p className="mt-2 font-display text-lg font-semibold text-[#292724]">
                    {cp.label}
                  </p>
                  <p className="text-xs text-[#6C655B]">
                    {cp.minTotal > 0
                      ? `Min order ${formatCurrency(cp.minTotal, 'INR')}`
                      : 'Applicable on all Counter Pickup & Dine-In orders'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyCoupon(cp.code)}
                  className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#254638] bg-[#F5EBDD] px-4 py-2 font-mono text-xs font-bold text-[#254638] transition hover:bg-[#254638] hover:text-[#F5EBDD] cursor-pointer"
                >
                  {copiedCode === cp.code ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {cp.code}
                    </>
                  )}
                </button>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* 7. Complete Menu Preview with Interactive Category Filter */}
      <section className="border-t border-[#542D26]/10 bg-[#EDE0CE]/50 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C87932]">
                Browse &amp; Order
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#292724] sm:text-3xl">
                Complete Menu Preview
              </h2>
            </div>
            <Link to="/menu">
              <Button variant="primary" size="sm">
                Full Menu ({products.length})
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setPreviewCat('all')}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                previewCat === 'all'
                  ? 'bg-[#254638] text-[#F5EBDD]'
                  : 'border border-[#542D26]/15 bg-white text-[#542D26]'
              }`}
            >
              All Items
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setPreviewCat(cat.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  previewCat === cat.id
                    ? 'bg-[#254638] text-[#F5EBDD]'
                    : 'border border-[#542D26]/15 bg-white text-[#542D26]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {previewItems.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                onSelect={setSelectedItem}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 8. Why Customers Choose Us */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <Reveal>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Award,
                title: 'Since 1989',
                desc: 'Serving Manikpur, Muzaffarpur with sweets, namkeen, bakery items, and quick bites.',
              },
              {
                icon: Flame,
                title: 'Freshly Prepared',
                desc: 'Sweets, crispy namkeen, fresh bakery treats, and hot fast food prepared for every visit.',
              },
              {
                icon: Store,
                title: 'Dine In & Counter Pickup',
                desc: 'Scan your table QR to dine in, or order online and pick up directly at our counter.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="flex items-start gap-4 bg-white p-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#254638] text-[#F5EBDD]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#292724]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#6C655B]">
                      {item.desc}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* 9. Restaurant Location, Storefront & Opening Hours */}
      <section className="border-t border-[#542D26]/10 bg-white py-12">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C87932]">
              Visit Our Shop
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#292724] sm:text-3xl">
              {tenant.name}
            </h2>
            <div className="mt-1.5">
              <HeritageTagline size="sm" />
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
                <dd className="text-[#292724]">{editableInfo.address}</dd>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
                <dd className="text-[#6C655B]">
                  {editableInfo.operatingHours || 'Opening hours can be updated in Owner Settings'}
                </dd>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
                <dd className="text-[#6C655B]">
                  {editableInfo.phone || 'Contact phone not added yet'}
                </dd>
              </div>
              <div className="flex items-start gap-3">
                <Store className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
                <dd className="font-medium text-[#254638]">
                  Dine In &amp; Counter Pickup Only — No Home Delivery.
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-[#542D26]/12 bg-[#F5EBDD] shadow-sm">
              <div className="aspect-[2/1] w-full overflow-hidden">
                <img
                  src="/images/nirmal/storefront.jpg"
                  alt="Nirmal Sweets & Namkeen storefront signboard on Rewa Road, Manikpur"
                  loading="lazy"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-12">
            <RestaurantMap name={tenant.name} address={editableInfo.address} />
          </div>
        </div>
      </section>

      {/* 10. Customer Reviews (Honest State — No Invented Reviews) */}
      <section className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6">
        <MessageSquareQuote className="mx-auto h-7 w-7 text-[#C87932]" />
        <h2 className="mt-2 font-display text-2xl font-bold text-[#292724]">
          Customer Reviews
        </h2>
        <p className="mx-auto mt-2 max-w-md text-xs text-[#6C655B] sm:text-sm">
          Verified customer reviews will appear here once published by {tenant.name}. We never display fake or invented testimonials.
        </p>
      </section>

      <StickyCartBar />

      <CustomizationModal
        item={selectedItem}
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        onAddToCart={handleAddToCart}
      />

      {/* 11. Footer */}
      <Footer />
    </div>
  );
}
