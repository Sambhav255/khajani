import { StarRating } from '@/components/ui/StarRating';
import { Rating } from '@/types';

interface RatingDisplayProps {
  myRating: Rating | null;
  partnerRating: Rating | null;
  myName: string | null;
  partnerName: string | null;
}

export function RatingDisplay({ myRating, partnerRating, myName, partnerName }: RatingDisplayProps) {
  if (!myRating && !partnerRating) return null;

  return (
    <div className="flex gap-3">
      {[
        { rating: myRating, label: myName ?? 'You' },
        { rating: partnerRating, label: partnerName ?? 'Partner' },
      ].map(({ rating, label }) => (
        <div key={label} className="flex-1 bg-gray-50 rounded-2xl p-3.5">
          <p className="text-xs font-medium text-gray-400 mb-2">{label}</p>
          {rating ? (
            <>
              <StarRating value={rating.stars} readOnly size="sm" />
              {rating.note && (
                <p className="text-xs text-gray-500 mt-2 italic leading-relaxed">"{rating.note}"</p>
              )}
            </>
          ) : (
            <p className="text-xs text-gray-400">Not rated yet</p>
          )}
        </div>
      ))}
    </div>
  );
}
