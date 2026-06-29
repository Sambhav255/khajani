'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { TopBar } from '@/components/layout/TopBar';
import { PlaceSearch } from '@/components/places/PlaceSearch';
import { PlacePreview } from '@/components/places/PlacePreview';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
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
  const [errorMsg, setErrorMsg] = useState('');

  const isManual = selected?.google_place_id === '';
  const effectiveName = isManual ? manualName : (selected?.name ?? '');

  // Show the typed name in the preview while user is entering it manually
  const previewDetails = selected
    ? (isManual ? { ...selected, name: manualName || 'New place' } : selected)
    : null;

  function handleSelect(details: PlaceDetails) {
    setSelected(details);
    setCuisine('');
    setNote('');
    setManualName('');
    setStep('confirm');
  }

  async function handleSave() {
    if (!selected || !effectiveName) return;
    setSaving(true);
    setErrorMsg('');
    const place = await addPlace({
      name: effectiveName,
      google_place_id: isManual ? undefined : (selected.google_place_id || undefined),
      address: isManual ? undefined : (selected.address || undefined),
      area: selected.area ?? undefined,
      // Don't store hardcoded city-center coords for manual entries
      lat: isManual ? undefined : (selected.lat || undefined),
      lng: isManual ? undefined : (selected.lng || undefined),
      photo_url: selected.photo_url ?? undefined,
      hours: selected.hours ?? undefined,
      google_rating: selected.google_rating ?? undefined,
      price_level: selected.price_level ?? undefined,
      cuisine: cuisine || undefined,
      note: note || undefined,
    });
    setSaving(false);
    if (place) {
      // replace so back-from-detail goes to wishlist, not this confirm screen
      router.replace(`/places/${place.id}`);
    } else {
      setErrorMsg('Could not save. Check your connection and try again.');
    }
  }

  return (
    <div className="max-w-lg mx-auto">
      <TopBar
        title={step === 'search' ? 'Add a place' : 'Confirm'}
        showBack={step === 'confirm'}
        onBack={step === 'confirm' ? () => setStep('search') : undefined}
      />

      <div className="px-4 py-4 flex flex-col gap-5">
        {step === 'search' ? (
          <>
            <p className="text-sm text-gray-400">Search for a restaurant or café in the Kathmandu Valley</p>
            <PlaceSearch onSelect={handleSelect} />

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
                      lat: 0,
                      lng: 0,
                      photo_url: null,
                      hours: null,
                      google_rating: null,
                      price_level: null,
                    });
                    setManualName('');
                    setStep('confirm');
                  }}
                  className="text-rose-500 font-medium"
                >
                  Add manually
                </button>
              </p>
            </div>
          </>
        ) : previewDetails ? (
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
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-400"
                />
              </div>
            )}
            <PlacePreview
              details={previewDetails}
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

      {errorMsg && (
        <Toast message={errorMsg} type="error" onDismiss={() => setErrorMsg('')} />
      )}
    </div>
  );
}
