'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TopBar } from '@/components/layout/TopBar';
import { PlaceCard } from '@/components/places/PlaceCard';
import { PlaceCardSkeleton } from '@/components/places/PlaceCardSkeleton';
import { PlaceFilters } from '@/components/places/PlaceFilters';
import { usePlaces } from '@/hooks/usePlaces';
import { useAllRatings } from '@/hooks/useAllRatings';
import { useIdentityContext } from '@/context/IdentityContext';
import { PlaceStatus, Place } from '@/types';

type SortOption = 'newest' | 'oldest' | 'google_rating' | 'name';

export default function WishlistPage() {
  const router = useRouter();
  const { places, loading } = usePlaces();
  const allRatings = useAllRatings();
  const { myName } = useIdentityContext();
  const [statusFilter, setStatusFilter] = useState<PlaceStatus | 'all'>('all');
  const [areaFilter, setAreaFilter] = useState('All areas');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const wantToTry = useMemo(() =>
    places.filter((p) => p.status === 'want_to_try'), [places]);

  const filtered = useMemo(() => {
    let result = [...places];

    if (statusFilter !== 'all') {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (areaFilter !== 'All areas') {
      result = result.filter((p) => p.area === areaFilter);
    }

    result.sort((a: Place, b: Place) => {
      if (sortBy === 'newest') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (sortBy === 'oldest') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sortBy === 'google_rating') return (b.google_rating ?? 0) - (a.google_rating ?? 0);
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return 0;
    });

    return result;
  }, [places, statusFilter, areaFilter, sortBy]);

  function handleSurprise() {
    if (wantToTry.length === 0) return;
    const pick = wantToTry[Math.floor(Math.random() * wantToTry.length)];
    router.push(`/places/${pick.id}`);
  }

  return (
    <div className="max-w-lg mx-auto">
      <TopBar
        title="Khajani"
        right={
          wantToTry.length > 0 ? (
            <button
              onClick={handleSurprise}
              aria-label="Surprise me — pick a random place to try"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 active:scale-95 transition-all"
            >
              <span>🎲</span>
              <span>Surprise me</span>
            </button>
          ) : null
        }
      />

      <div className="px-4 py-3">
        <PlaceFilters
          activeStatus={statusFilter}
          onStatusChange={setStatusFilter}
          activeArea={areaFilter}
          onAreaChange={setAreaFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
        />
      </div>

      <div className="px-4 pb-6">
        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => <PlaceCardSkeleton key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            {places.length === 0 ? (
              <>
                <div className="text-5xl mb-4">🍽️</div>
                <p className="text-gray-700 font-semibold">Nothing saved yet</p>
                <p className="text-gray-400 text-sm mt-1">Tap + to add your first restaurant</p>
              </>
            ) : (
              <>
                <div className="text-4xl mb-3">🔍</div>
                <p className="text-gray-600 font-medium">No places match</p>
                <button
                  onClick={() => { setStatusFilter('all'); setAreaFilter('All areas'); }}
                  className="text-rose-500 text-sm mt-2 font-medium"
                >
                  Clear filters
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((place) => {
              const myRating = allRatings.find(
                (r) => r.place_id === place.id && r.user_name === myName
              );
              return <PlaceCard key={place.id} place={place} avgRating={myRating?.stars} />;
            })}
            <p className="text-center text-xs text-gray-300 py-2">
              {filtered.length} {filtered.length === 1 ? 'place' : 'places'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
