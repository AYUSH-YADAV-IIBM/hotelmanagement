import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, QrCode, Clock, Phone, Store, UtensilsCrossed } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Button } from '../../components/ui/Button';
import { TiltCard } from '../../components/ui/TiltCard';
import { Reveal } from '../../components/ui/Reveal';
import { PhotoSlot } from '../../components/ui/PhotoSlot';
import { SplitLetters, SplitWords, AnimatedNumber } from '../../components/ui/AnimatedText';
import { RestaurantMap } from '../../components/map/RestaurantMap';
import { useTenant } from '../../context/TenantContext';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../utils/format';

export function LandingPage() {
  const { tenant } = useTenant();
  const { products, categories, websiteDesign } = useStore();
  const { editableInfo } = tenant;

  const popularItems = products.filter(
    (p) => p.categoryId === 'sweets' || p.categoryId === 'namkeen'
  ).slice(0, 3);
  const bestSellers = products.slice(0, 6);

  const [thaliTilt, setThaliTilt] = useState({ x: 0, y: 0 });
  const handleThaliMove = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    setThaliTilt({ x, y });
  };

  return (
    <div className="min-h-screen bg-[#F5EBDD] text-[#292724]">
      <Navbar />

      {/* 1. Balanced Editorial Hero — Exact 1.96:1 aspect ratio prevents signboard cropping */}
      <section className="border-b border-[#542D26]/10">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:gap-14 lg:px-8">
          <div className="min-w-0 lg:col-span-6 fc-fade-up">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C87932]">
              {tenant.established} · Muzaffarpur, Bihar
            </p>
            <h1 className="mt-3 break-words font-display text-3xl leading-[1.18] font-semibold tracking-tight text-[#292724] sm:text-4xl lg:text-[2.85rem]">
              <SplitLetters text={tenant.name} baseDelay={80} stepDelay={22} />
            </h1>
            <p className="mt-2.5 font-display text-lg italic text-[#542D26]">
              <SplitWords text="A Taste of Tradition" baseDelay={420} stepDelay={90} />
            </p>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#6C655B] sm:text-base">
              {websiteDesign.welcomeNote}
            </p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#254638]/20 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#254638]">
              <Store className="h-3.5 w-3.5 shrink-0 text-[#C87932]" />
              Dine In &amp; Counter Pickup Only — No Home Delivery.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/menu">
                <Button variant="primary" size="lg">
                  Order Now
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/menu">
                <Button variant="outline" size="lg">
                  Explore Menu
                </Button>
              </Link>
              <Link to="/scan">
                <Button variant="saffron" size="lg">
                  <QrCode className="h-4 w-4" />
                  Scan QR Code
                </Button>
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6 fc-fade-up">
            <TiltCard maxTilt={3.5}>
              <div className="overflow-hidden rounded-xl border border-[#542D26]/12 bg-white shadow-[0_18px_42px_rgba(84,45,38,0.14)] transition-shadow duration-300 hover:shadow-[0_24px_54px_rgba(84,45,38,0.2)]">
                <div className="aspect-[2/1] w-full overflow-hidden bg-[#292724]/5">
                  <img
                    src="/images/nirmal/storefront.jpg"
                    alt="Nirmal Sweets & Namkeen storefront signboard on Rewa Road, Manikpur"
                    className="h-full w-full object-cover object-top transition-transform duration-700 hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#542D26]/10 bg-white px-4 py-2.5 text-xs text-[#6C655B]">
                  <span>Rewa Road, Manikpur, Muzaffarpur</span>
                  <span className="font-semibold text-[#542D26]">{tenant.established}</span>
                </div>
              </div>
            </TiltCard>
          </div>
        </div>
      </section>

      {/* 2. Food Categories — Clean Typographic Strip */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
                Categories
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#292724]">
                What We Serve
              </h2>
            </div>
            <Link
              to="/qr?table=T-01"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#254638] hover:underline"
            >
              <QrCode className="h-4 w-4" />
              QR Table Ordering
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <Link
              to="/scan"
              className="group flex items-start gap-4 rounded-2xl border border-[#254638]/20 bg-white p-5 transition hover:border-[#254638] hover:shadow-[0_10px_24px_rgba(37,70,56,0.08)]"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#254638] text-[#F5EBDD]">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold text-[#292724] group-hover:text-[#254638]">
                  Dine In
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6C655B]">
                  Scan the QR code on your table to view the menu and order directly to your table.
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#254638]">
                  Scan Table QR <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            <Link
              to="/menu?mode=pickup"
              className="group flex items-start gap-4 rounded-2xl border border-[#C87932]/25 bg-white p-5 transition hover:border-[#C87932] hover:shadow-[0_10px_24px_rgba(200,121,50,0.1)]"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C87932] text-white">
                <Store className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold text-[#292724] group-hover:text-[#8C4E18]">
                  Counter Pickup
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6C655B]">
                  Place your order online and collect it directly from the restaurant counter. No home delivery.
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#C87932]">
                  Order for Pickup <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/menu?category=${cat.id}`}
                className="group flex flex-col justify-between rounded-xl border border-[#542D26]/12 bg-white px-5 py-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#254638] hover:shadow-[0_8px_20px_rgba(37,70,56,0.08)]"
              >
                <span className="font-display text-lg font-semibold text-[#292724] group-hover:text-[#254638]">
                  {cat.name}
                </span>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#6C655B] group-hover:text-[#C87932]">
                  View items <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 3. Popular Sweets & Namkeen — Photo Cards with Subtle 3D Tilt */}
      <section className="border-y border-[#542D26]/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
                  Demo Selection
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#292724]">
                  Popular Sweets &amp; Namkeen
                </h2>
              </div>
              <p className="text-xs text-[#6C655B]">
                Sample products and INR prices are placeholder demo data.
              </p>
            </div>
          </Reveal>

          <div className="mt-9 grid gap-6 md:grid-cols-3">
            {popularItems.map((item, idx) => (
              <Reveal key={item.id} delay={idx * 60}>
                <TiltCard maxTilt={4}>
                  <Link
                    to={`/menu?category=${item.categoryId}`}
                    className="group block overflow-hidden rounded-xl border border-[#542D26]/10 bg-[#F5EBDD]/40 transition-shadow duration-300 hover:shadow-[0_14px_30px_rgba(84,45,38,0.1)]"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#EDE0CE]">
                      <PhotoSlot
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        label={item.name}
                        hint="Demo item"
                      />
                    </div>
                    <div className="p-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-display text-xl font-semibold text-[#292724]">
                          {item.name}
                        </h3>
                        <span className="shrink-0 text-sm font-semibold text-[#C87932]">
                          {formatCurrency(item.price, 'INR')}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-sm text-[#6C655B]">
                        {item.description}
                      </p>
                      <p className="mt-3 text-xs font-medium text-[#254638]">
                        {item.unitLabel}
                      </p>
                    </div>
                  </Link>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Restaurant Introduction + Subtle 3D Thali Visual */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="flex justify-center lg:col-span-5">
            <div
              onMouseMove={handleThaliMove}
              onMouseLeave={() => setThaliTilt({ x: 0, y: 0 })}
              className="fc-perspective"
            >
              <div
                style={{
                  transform: `rotateX(${-thaliTilt.y}deg) rotateY(${thaliTilt.x}deg)`,
                  transition: 'transform 260ms ease-out',
                }}
                className="relative h-64 w-64 overflow-hidden rounded-full border-4 border-[#C87932]/55 bg-[#EDE0CE] wh-thali-shadow sm:h-76 sm:w-76"
              >
                <img
                  src="/images/thali-hero.jpg"
                  alt="Traditional Indian sweets and snacks serving platter"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
                Our Story
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#292724] sm:text-4xl">
                Serving Manikpur, {tenant.established}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#6C655B] sm:text-base">
                {editableInfo.aboutNote}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {tenant.businessProfile.slice(0, 5).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#542D26]/15 bg-white px-3 py-1 text-xs font-medium text-[#542D26]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-7 grid max-w-md grid-cols-3 gap-4 border-t border-[#542D26]/12 pt-5">
                <div>
                  <p className="font-display text-2xl font-semibold text-[#254638]">
                    <AnimatedNumber value={1989} />
                  </p>
                  <p className="text-[11px] font-medium text-[#6C655B]">Established</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-semibold text-[#254638]">
                    <AnimatedNumber value={categories.length} />
                  </p>
                  <p className="text-[11px] font-medium text-[#6C655B]">Categories</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-semibold text-[#C87932]">
                    <AnimatedNumber value={products.length} />
                  </p>
                  <p className="text-[11px] font-medium text-[#6C655B]">Menu Items</p>
                </div>
              </div>
              <div className="mt-7">
                <Link to="/contact">
                  <Button variant="outline">Visit Our Shop</Button>
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 5. Best-Selling Demo Picks — Distinct Menu-Board Ruled List */}
      <section className="border-y border-[#542D26]/10 bg-[#EDE0CE]/55">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal>
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
                Menu Preview (Demo Prices)
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#292724]">
                Best-Selling Products
              </h2>
            </div>

            <div className="mt-10 divide-y divide-[#542D26]/15 rounded-2xl border border-[#542D26]/12 bg-white px-6 py-2 sm:px-8">
              {bestSellers.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 py-5"
                >
                  <div>
                    <Link
                      to={`/menu?category=${item.categoryId}`}
                      className="font-display text-lg font-semibold text-[#292724] transition hover:text-[#254638]"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-[#6C655B]">
                      {item.unitLabel} · {item.station}
                    </p>
                  </div>
                  <span className="shrink-0 font-sans text-sm font-semibold text-[#C87932]">
                    {formatCurrency(item.price, 'INR')}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-8 text-center">
              <Link to="/menu">
                <Button variant="primary" size="lg">
                  Browse Full Menu
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. Why Customers Choose Us — Quiet Typographic Columns */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
            Our Promise
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#292724]">
            Why Customers Choose Us
          </h2>

          <div className="mt-10 grid gap-8 border-t border-[#542D26]/15 pt-8 md:grid-cols-3">
            {[
              {
                num: '01',
                title: 'Wide Variety Under One Roof',
                desc: 'Indian sweets, savory namkeen, bakery cakes, quick fast food, and refreshing drinks for every visit.',
              },
              {
                num: '02',
                title: 'Family & Kids Friendly',
                desc: 'Comfortable dine-in space with quick bites, small plates, and sweet treats suited for all ages.',
              },
              {
                num: '03',
                title: 'Simple Table Ordering',
                desc: 'Scan the table QR code or browse our online menu to customize your items easily.',
              },
            ].map((col) => (
              <div key={col.num}>
                <span className="font-display text-sm font-semibold text-[#C87932]">
                  {col.num}
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#292724]">
                  {col.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6C655B]">
                  {col.desc}
                </p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 7. Contact & Location */}
      <section className="border-t border-[#542D26]/10 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C87932]">
              Visit Us
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#292724]">
              Location &amp; Hours
            </h2>
            <p className="mt-3 max-w-md text-sm text-[#6C655B]">
              Phone number and opening hours can be updated by shop staff from Settings. Dine In &amp; Counter Pickup Only — No Home Delivery.
            </p>
          </div>

          <div className="lg:col-span-6">
            <dl className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
                <dd className="text-[#292724]">{editableInfo.address}</dd>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
                <dd className="text-[#6C655B]">
                  {editableInfo.operatingHours || 'Opening hours not added yet'}
                </dd>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
                <dd className="text-[#6C655B]">
                  {editableInfo.phone || 'Phone number not added yet'}
                </dd>
              </div>
              <div className="flex items-start gap-3">
                <Store className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
                <dd className="font-medium text-[#254638]">
                  Dine In &amp; Counter Pickup Only — No Home Delivery.
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/contact">
                <Button variant="primary" size="sm">Contact &amp; Help</Button>
              </Link>
              <Link to="/menu">
                <Button variant="outline" size="sm">View Menu</Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-12">
            <RestaurantMap name={tenant.name} address={editableInfo.address} />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
