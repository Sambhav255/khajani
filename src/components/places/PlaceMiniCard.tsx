import Image from 'next/image';
import Link from 'next/link';
import { Place } from '@/types';
import { StatusBadge } from '@/components/ui/Badge';

interface PlaceMiniCardProps {
  place: Place;
  onClose: () => void;
}

export function PlaceMiniCard({ place, onClose }: PlaceMiniCardProps) {
  const directionUrl = place.lat && place.lng
    ? `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}${place.google_place_id ? `&destination_place_id=${place.google_place_id}` : ''}`
    : null;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden w-64">
      {place.photo_url ? (
        <div className="relative h-28 w-full">
          <Image src={place.photo_url} alt={place.name} fill className="object-cover" sizes="256px" />
        </div>
      ) : (
        <div className="h-28 bg-gradient-to-br from-rose-50 to-pink-50 flex items-center justify-center">
          <span className="text-3xl">🍽️</span>
        </div>
      )}

      <div className="p-3">
        <div className="flex items-start justify-between gap-1 mb-1">
          <p className="text-sm font-semibold text-gray-900 leading-tight">{place.name}</p>
          <button onClick={onClose} className="p-0.5 text-gray-300 hover:text-gray-500 shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {place.area && <p className="text-xs text-gray-400 mb-2">{place.area}</p>}

        <div className="flex items-center gap-2 mb-3">
          <StatusBadge status={place.status} />
          {place.google_rating && (
            <span className="text-xs text-gray-400">★ {place.google_rating}</span>
          )}
        </div>

        <div className="flex gap-2">
          <Link
            href={`/places/${place.id}`}
            className="flex-1 py-1.5 text-xs font-medium text-center bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200"
          >
            View
          </Link>
          {directionUrl && (
            <a
              href={directionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-1.5 text-xs font-medium text-center bg-rose-500 text-white rounded-xl hover:bg-rose-600"
            >
              Directions
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
