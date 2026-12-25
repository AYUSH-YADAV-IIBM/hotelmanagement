import { MapPin, Navigation, ExternalLink } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

/**
 * Find-the-restaurant map using exact configured address only.
 * Zero invented coordinates, zero delivery routes, zero rider tracking.
 * Uses native lazy-loaded iframe for fast page loads without heavy map bundles.
 */
export function RestaurantMap({ name, address }) {
  const query = encodeURIComponent(`${name}, ${address}`);
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=85.20%2C26.05%2C85.55%2C26.25&layer=mapnik`;
  const directionsUrl = `https://www.openstreetmap.org/search?query=${query}`;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;

  return (
    <Card className="overflow-hidden border-[#542D26]/12 bg-white">
      <div className="relative h-64 w-full bg-[#EDE0CE] sm:h-72">
        <iframe
          title={`Map showing area near ${name}`}
          src={osmEmbedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full border-0"
        />
        <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-[#542D26]/15 bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#254638] shadow-xs">
          Find Our Restaurant · Pickup &amp; Dine-In
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 border-t border-[#542D26]/10 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
          <div>
            <p className="font-display text-base font-semibold text-[#292724]">{name}</p>
            <p className="text-xs text-[#6C655B]">{address}</p>
            <p className="mt-1 text-[11px] font-medium text-[#C87932]">
              Approximate area shown — click Get Directions for exact navigation.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="primary" size="sm">
              <Navigation className="h-3.5 w-3.5" />
              Get Directions
            </Button>
          </a>
          <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Open Map
            </Button>
          </a>
        </div>
      </div>
    </Card>
  );
}
