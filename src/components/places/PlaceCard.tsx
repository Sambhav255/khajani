import Link from 'next/link';
import Image from 'next/image';
import { Place } from '@/types';
import { StatusBadge } from '@/components/ui/Badge';
import { priceSymbol, formatDate } from '@/lib/utils';

interface PlaceCardProps {
  place: Place;
  avgRating?: number;
}

export function PlaceCard({ place, avgRating }: PlaceCardProps) {
  return (
    <Link href={`/places/${place.id}`} className="block">
      <div className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm active:scale-[0.98] transition-transform">
        {place.photo_url ? (
          <div className="relative h-40 w-full">
            <Image
              src={place.photo_url}
              alt={place.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 400px"
            />
          </div>
        ) : (
          <div className="h-40 w-full bg-gradient-to-br from-rose-50 to-pink-50 flex items-center justify-center">
            <span className="text-4xl">🍽️</span>
          </div>
        )}

        <div className="p-3.5">
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <h3 className="font-semibold text-gray-900 text-sm leading-tight">{place.name}</h3>
            <StatusBadge status={place.status} className="shrink-0" />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-gray-400 flex-wrap">
            {place.area && <span>{place.area}</span>}
            {place.cuisine && <><span>·</span><span>{place.cuisine}</span></>}
            {place.price_level != null && <><span>·</span><span>{priceSymbol(place.price_level)}</span></>}
          </div>

          <div className="flex items-center justify-between mt-2.5">
            {avgRating ? (
              <div className="flex items-center gap-1 text-xs text-amber-600">
                <span>★</span>
                <span className="font-medium">{avgRating.toFixed(1)}</span>
                <span className="text-gray-400">you rated</span>
              </div>
            ) : place.google_rating ? (
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <span>★</span>
                <span>{place.google_rating}</span>
                <span>Google</span>
              </div>
            ) : (
              <span />
            )}

            {place.planned_date && (
              <span className="text-xs text-sky-500 font-medium">
                📅 {formatDate(place.planned_date)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
