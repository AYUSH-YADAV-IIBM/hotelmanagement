import { MapPin, Phone, Clock, Store, HelpCircle, MessageSquare } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { RestaurantMap } from '../../components/map/RestaurantMap';
import { useTenant } from '../../context/TenantContext';

export function ContactPage() {
  const { tenant } = useTenant();
  const { editableInfo } = tenant;

  return (
    <div className="min-h-screen bg-[#F5EBDD] text-[#292724] flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Badge tone="saffron" className="wh-heritage-year border border-[#C87932]/35 bg-white">
          {tenant.established}
        </Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#292724]">
          Contact &amp; Help
        </h1>
        <p className="mt-1 text-sm text-[#6C655B]">
          Find {tenant.name} in Manikpur, Muzaffarpur.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Card className="p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDE0CE] text-[#254638]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[#292724]">Address</h2>
                <p className="mt-1 text-sm text-[#6C655B] leading-relaxed">
                  {editableInfo.address}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDE0CE] text-[#254638]">
                <Phone className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[#292724]">Phone</h2>
                <p className="mt-1 text-sm text-[#6C655B]">
                  {editableInfo.phone || 'Not added yet. Shop staff can update this in Settings.'}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDE0CE] text-[#254638]">
                <Clock className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[#292724]">Opening Hours</h2>
                <p className="mt-1 text-sm text-[#6C655B]">
                  {editableInfo.operatingHours || 'Not added yet. Shop staff can update this in Settings.'}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDE0CE] text-[#254638]">
                <Store className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[#292724]">Ordering Options</h2>
                <p className="mt-1 text-sm font-medium text-[#254638]">
                  Dine In &amp; Counter Pickup Only — No Home Delivery.
                </p>
              </div>
            </div>
          </Card>
        </div>

        <div className="mt-6">
          <RestaurantMap name={tenant.name} address={editableInfo.address} />
        </div>

        <Card className="mt-6 p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#292724]/8 text-[#292724]">
              <MessageSquare className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#292724]">WhatsApp Updates</h2>
              <p className="mt-1 text-sm text-[#6C655B]">
                WhatsApp order messages are ready to be connected later once the shop confirms its official number.
              </p>
            </div>
          </div>
        </Card>

        <Card className="mt-4 p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#292724]/8 text-[#292724]">
              <HelpCircle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#292724]">Help &amp; Feedback</h2>
              <p className="mt-1 text-sm text-[#6C655B]">
                Need help with a table order? Please ask any staff member inside {tenant.name}.
              </p>
            </div>
          </div>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
