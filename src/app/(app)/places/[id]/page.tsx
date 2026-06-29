'use client';

import { use, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { TopBar } from '@/components/layout/TopBar';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';
import { RatingDisplay } from '@/components/ratings/StarRatingDisplay';
import { RatingForm } from '@/components/ratings/RatingForm';
import { usePlaces } from '@/hooks/usePlaces';
import { useRatings } from '@/hooks/useRatings';
import { useIdentityContext } from '@/context/IdentityContext';
import { Place, PlaceStatus } from '@/types';
import { priceSymbol, cn } from '@/lib/utils';

const STATUS_ORDER: PlaceStatus[] = ['want_to_try', 'planned', 'visited'];
const STATUS_LABELS: Record<PlaceStatus, string> = {
  want_to_try: 'Want to try',
  planned: 'Planned',
  visited: 'Visited',
};

export default function PlaceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { places, loading, updateStatus, setPlannedDate, deletePlace } = usePlaces();
  const { myRating, partnerRating, upsertRating } = useRatings(id);
  const { myName, partnerName } = useIdentityContext();
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [plannedDate, setPlannedDateState] = useState('');
  const [toast, setToast] = useState<string>('');

  const place: Place | undefined = places.find((p) => p.id === id);

  useEffect(() => {
    setPlannedDateState(place?.planned_date ?? '');
  }, [place?.planned_date]);

  if (!place) {
    return (
      <div className="max-w-lg mx-auto">
        <TopBar title={loading || deleting ? '' : 'Place'} showBack />
        <div className="flex items-center justify-center h-64">
          {loading || deleting ? (
            <div className="w-8 h-8 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" />
          ) : (
            <p className="text-gray-400">Place not found</p>
          )}
        </div>
      </div>
    );
  }

  const currentIdx = STATUS_ORDER.indexOf(place.status);

  async function handleStatusChange(status: PlaceStatus) {
    const ok = await updateStatus(place!.id, status);
    if (!ok) { setToast('Could not update status. Try again.'); return; }
    if (status === 'visited') setRatingModalOpen(true);
    if (status === 'planned') setShowDatePicker(true);
  }

  async function handlePlanAgain() {
    const ok = await updateStatus(place!.id, 'planned');
    if (!ok) { setToast('Could not update status. Try again.'); return; }
    setShowDatePicker(true);
  }

  async function handleSavePlannedDate() {
    const ok = await setPlannedDate(place!.id, plannedDate || null);
    if (!ok) { setToast('Could not save date. Try again.'); return; }
    setShowDatePicker(false);
  }

  async function handleClearPlannedDate() {
    const ok = await setPlannedDate(place!.id, null);
    if (!ok) { setToast('Could not clear date. Try again.'); return; }
    setPlannedDateState('');
    setShowDatePicker(false);
  }

  async function handleDelete() {
    setDeleting(true);
    const ok = await deletePlace(place!.id);
    setDeleting(false);
    if (ok) {
      router.push('/wishlist');
    } else {
      setDeleteConfirm(false);
      setToast('Could not delete. Try again.');
    }
  }

  const directionUrl = place.lat && place.lng
    ? `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}${place.google_place_id ? `&destination_place_id=${place.google_place_id}` : ''}`
    : null;

  const weekdayText = (place.hours?.weekday_text as string[] | undefined) ?? [];
  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  const priceStr = place.price_level != null ? priceSymbol(place.price_level) : null;

  return (
    <div className="max-w-lg mx-auto pb-6">
      <TopBar
        title={place.name}
        showBack
        right={
          <button onClick={() => setDeleteConfirm(true)} aria-label="Remove place" className="p-1.5 text-gray-300 hover:text-red-400 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        }
      />

      {/* Hero photo */}
      {place.photo_url ? (
        <div className="relative h-56 w-full">
          <Image src={place.photo_url} alt={place.name} fill className="object-cover" sizes="100vw" />
        </div>
      ) : (
        <div className="h-56 bg-gradient-to-br from-rose-50 to-pink-50 flex items-center justify-center">
          <span className="text-6xl">🍽️</span>
        </div>
      )}

      <div className="px-4 py-5 flex flex-col gap-5">

        {/* Header */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-xl font-bold text-gray-900 leading-tight">{place.name}</h1>
            <StatusBadge status={place.status} />
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-gray-400 mt-1.5">
            {place.area && <span>{place.area}</span>}
            {place.cuisine && <span>· {place.cuisine}</span>}
            {priceStr && <span>· {priceStr}</span>}
            {place.google_rating && <span>· ★ {place.google_rating}</span>}
          </div>
          {place.address && <p className="text-sm text-gray-400 mt-1">{place.address}</p>}
          {place.note && (
            <p className="text-sm text-gray-600 mt-3 italic bg-rose-50 px-3 py-2.5 rounded-xl border border-rose-100">
              "{place.note}"
            </p>
          )}
        </div>

        {/* Status stepper */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2.5">Status</p>
          <div className="flex gap-2">
            {STATUS_ORDER.map((s, i) => (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                disabled={place.status === 'visited' && s !== 'visited'}
                className={cn(
                  'flex-1 py-2.5 px-2 rounded-xl text-xs font-semibold transition-all border',
                  place.status === s
                    ? 'bg-rose-500 text-white border-rose-500 shadow-sm shadow-rose-200'
                    : i <= currentIdx
                    ? 'bg-rose-50 text-rose-500 border-rose-200'
                    : 'bg-white text-gray-400 border-gray-200',
                  place.status === 'visited' && s !== 'visited' ? 'opacity-40 cursor-not-allowed' : ''
                )}
              >
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          {/* Plan to go again — shown only when already visited */}
          {place.status === 'visited' && (
            <button
              onClick={handlePlanAgain}
              className="mt-2.5 w-full py-2.5 rounded-xl text-xs font-semibold border-2 border-dashed border-rose-200 text-rose-400 hover:border-rose-300 hover:text-rose-500 hover:bg-rose-50 active:scale-[0.98] transition-all"
            >
              Plan to go again →
            </button>
          )}
        </div>

        {/* Planned date */}
        {place.status !== 'visited' && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Planned date</p>
              <button onClick={() => setShowDatePicker(!showDatePicker)} className="text-xs text-rose-500 font-medium">
                {place.planned_date ? 'Change' : 'Set date'}
              </button>
            </div>
            {place.planned_date && (
              <p className="text-sm text-sky-500 font-semibold">
                📅 {new Date(place.planned_date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </p>
            )}
            {showDatePicker && (
              <div className="flex gap-2 mt-2">
                <DatePicker value={plannedDate} onChange={setPlannedDateState} className="flex-1" />
                <Button size="sm" onClick={handleSavePlannedDate}>Save</Button>
                {place.planned_date && (
                  <Button size="sm" variant="ghost" onClick={handleClearPlannedDate}>Clear</Button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Ratings — always visible when ratings exist, even when re-planning a return visit */}
        {(place.status === 'visited' || myRating || partnerRating) && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  {place.status !== 'visited' && (myRating || partnerRating) ? 'Last visit' : 'Ratings'}
                </p>
                {place.status === 'planned' && (myRating || partnerRating) && (
                  <p className="text-xs text-gray-400 mt-0.5">You can update your rating after the next visit</p>
                )}
              </div>
              {place.status === 'visited' && (
                <Button size="sm" variant="secondary" onClick={() => setRatingModalOpen(true)}>
                  {myRating ? 'Update' : 'Rate this place'}
                </Button>
              )}
            </div>
            <RatingDisplay
              myRating={myRating}
              partnerRating={partnerRating}
              myName={myName}
              partnerName={partnerName}
            />
          </div>
        )}

        {/* Opening hours */}
        {weekdayText.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2.5">Hours</p>
            <div className="bg-gray-50 rounded-2xl px-4 py-3 flex flex-col gap-1.5">
              {weekdayText.map((h, i) => {
                const colonIdx = h.indexOf(': ');
                const day = colonIdx > -1 ? h.slice(0, colonIdx) : h;
                const hours = colonIdx > -1 ? h.slice(colonIdx + 2) : '';
                const isToday = day.toLowerCase() === todayName.toLowerCase();
                return (
                  <div key={i} className={cn('flex gap-3 text-xs', isToday ? 'font-semibold' : '')}>
                    <span className={cn('w-24 shrink-0', isToday ? 'text-rose-500' : 'text-gray-400')}>{day}</span>
                    <span className={cn(isToday ? 'text-gray-900' : 'text-gray-600')}>{hours || 'Closed'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Directions */}
        {directionUrl && (
          <a href={directionUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="secondary" size="lg" className="w-full">
              <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              Get directions
            </Button>
          </a>
        )}
      </div>

      {/* Rating Modal — key forces remount when rating data loads, fixing stale star state */}
      <Modal open={ratingModalOpen} onClose={() => setRatingModalOpen(false)} title="Rate this place">
        <RatingForm
          key={myRating?.id ?? 'new-rating'}
          existing={myRating}
          onSave={async (stars, note, date) => {
            const ok = await upsertRating(stars, note, date);
            if (ok) {
              setRatingModalOpen(false);
            } else {
              setToast('Could not save rating. Try again.');
            }
          }}
        />
      </Modal>

      {/* Delete confirm modal */}
      <Modal open={deleteConfirm} onClose={() => setDeleteConfirm(false)} title="Remove place?">
        <p className="text-sm text-gray-500 mb-5">
          This will remove <strong>{place.name}</strong> from your shared list for both of you.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setDeleteConfirm(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" className="flex-1" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Removing…' : 'Remove'}
          </Button>
        </div>
      </Modal>

      {toast && <Toast message={toast} type="error" onDismiss={() => setToast('')} />}
    </div>
  );
}
