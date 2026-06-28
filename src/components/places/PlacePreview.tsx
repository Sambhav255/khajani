import Image from 'next/image';
import { PlaceDetails } from '@/lib/google/places';
import { priceSymbol } from '@/lib/utils';

interface PlacePreviewProps {
  details: PlaceDetails;
  cuisine: string;
  note: string;
  onCuisineChange: (v: string) => void;
  onNoteChange: (v: string) => void;
}

export function PlacePreview({ details, cuisine, note, onCuisineChange, onNoteChange }: PlacePreviewProps) {
  return (
    <div className="flex flex-col gap-4">
      {details.photo_url ? (
        <div className="relative h-40 w-full rounded-xl overflow-hidden">
          <Image src={details.photo_url} alt={details.name} fill className="object-cover" sizes="100vw" />
        </div>
      ) : (
        <div className="h-40 rounded-xl bg-gradient-to-br from-rose-50 to-pink-50 flex items-center justify-center">
          <span className="text-4xl">🍽️</span>
        </div>
      )}

      <div>
        <h2 className="text-lg font-bold text-gray-900">{details.name}</h2>
        <p className="text-sm text-gray-500 mt-0.5">{details.address}</p>
        <div className="flex gap-3 mt-2 text-sm text-gray-500">
          {details.google_rating && <span>★ {details.google_rating}</span>}
          {details.price_level != null && <span>{priceSymbol(details.price_level)}</span>}
          {details.area && <span>{details.area}</span>}
        </div>
      </div>

      {/* Optional fields */}
      <div className="flex flex-col gap-3">
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-1">Cuisine (optional)</label>
          <input
            type="text"
            value={cuisine}
            onChange={(e) => onCuisineChange(e.target.value)}
            placeholder="Italian, Nepali, Continental…"
            className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-400"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-1">Note (optional)</label>
          <input
            type="text"
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="The rooftop is the move…"
            className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-400"
          />
        </div>
      </div>
    </div>
  );
}
