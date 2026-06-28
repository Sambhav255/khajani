'use client';

import { useMemo } from 'react';
import { TopBar } from '@/components/layout/TopBar';
import { PlaceCard } from '@/components/places/PlaceCard';
import { usePlaces } from '@/hooks/usePlaces';

export default function UpcomingPage() {
  const { places, loading } = usePlaces();
  const today = new Date().toISOString().split('T')[0];

  const upcoming = useMemo(() =>
    places
      .filter((p) => p.planned_date && p.planned_date >= today)
      .sort((a, b) => (a.planned_date ?? '').localeCompare(b.planned_date ?? '')),
    [places, today]
  );

  const past = useMemo(() =>
    places
      .filter((p) => p.planned_date && p.planned_date < today && p.status === 'planned')
      .sort((a, b) => (b.planned_date ?? '').localeCompare(a.planned_date ?? '')),
    [places, today]
  );

  return (
    <div className="max-w-lg mx-auto">
      <TopBar title="Upcoming" />

      <div className="px-4 py-4 flex flex-col gap-6">
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
        ) : upcoming.length === 0 && past.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="text-5xl mb-4">📅</div>
            <p className="text-gray-500 font-medium">No plans yet</p>
            <p className="text-gray-400 text-sm mt-1">Go to a place and set a date to plan your next outing</p>
          </div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-gray-700 mb-3">Coming up</h2>
                <div className="flex flex-col gap-3">
                  {upcoming.map((place) => <PlaceCard key={place.id} place={place} />)}
                </div>
              </section>
            )}
            {past.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-gray-400 mb-3">Past planned (not yet visited)</h2>
                <div className="flex flex-col gap-3">
                  {past.map((place) => <PlaceCard key={place.id} place={place} />)}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
