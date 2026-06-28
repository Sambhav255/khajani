'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { TopBar } from '@/components/layout/TopBar';
import { PlaceSearch } from '@/components/places/PlaceSearch';
import { PlacePreview } from '@/components/places/PlacePreview';
import { Button } from '@/components/ui/Button';
import { usePlaces } from '@/hooks/usePlaces';
import { PlaceDetails } from '@/lib/google/places';

type Step = 'search' | 'confirm';

export default function AddPlacePage() {
  const router = useRouter();
  const { addPlace } = usePlaces();
  const [step, setStep] = useState<Step>('search');
  const [selected, setSelected] = useState<PlaceDetails | null>(null);
  const [cuisine, setCuisine] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [manualName, setManualName] = useState('');

  const isManual = selected?.google_place_id === '';
  const effectiveName = isManual ? manualName : (selected?.name ?? '');

  function handleSelect(details: PlaceDetails) {
    setSelected(details);
    setCuisine('');
    setNote('');
    setManualName('');
    setStep('confirm');
  }

  async function handleSave() {
    if (!selected) return;
    setSaving(true);
    const place = await addPlace({
      name: effectiveName,
      google_place_id: selected.google_place_id,
      address: selected.address,
      area: selected.area ?? undefined,
      lat: selected.lat,
      lng: selected.lng,
      photo_url: selected.photo_url ?? undefined,
      hours: selected.hours ?? undefined,
      google_rating: selected.google_rating ?? undefined,
      price_level: selected.price_level ?? undefined,
      cuisine: cuisine || undefined,
      note: note || undefined,
    });
    setSaving(false);
    if (place) router.push(`/places/${place.id}`);
  }

  return (
    <div className="max-w-lg mx-auto">
      <TopBar
        title={step === 'search' ? 'Add a place' : 'Confirm'}
        showBack={step === 'confirm'}
      />

      <div className="px-4 py-4 flex flex-col gap-5">
        {step === 'search' ? (
          <>
            <p className="text-sm text-gray-500">Search for a restaurant or café in the Kathmandu Valley</p>
            <PlaceSearch onSelect={handleSelect} />

            {/* Manual fallback */}
            <div className="text-center">
              <p className="text-xs text-gray-400">
                Can't find it?{' '}
                <button
                  onClick={() => {
                    setSelected({
                      name: '',
                      google_place_id: '',
                      address: '',
                      area: null,
                      lat: 27.7172,
                      lng: 85.3240,
                      photo_url: null,
                      hours: null,
                      google_rating: null,
                      price_level: null,
                    });
                    setStep('confirm');
                  }}
                  className="text-orange-500 font-medium"
                >
                  Add manually
                </button>
              </p>
            </div>
          </>
        ) : selected ? (
          <>
            {isManual && (
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Place name</label>
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="e.g. Roadhouse Café"
                  autoFocus
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            )}
            <PlacePreview
              details={selected}
              cuisine={cuisine}
              note={note}
              onCuisineChange={setCuisine}
              onNoteChange={setNote}
            />
            <div className="flex gap-3 pt-2">
              <Button variant="secondary" className="flex-1" onClick={() => setStep('search')}>
                Back
              </Button>
              <Button className="flex-1" onClick={handleSave} disabled={saving || !effectiveName}>
                {saving ? 'Saving…' : 'Save to wishlist'}
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
