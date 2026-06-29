'use client';

import { useEffect, useRef, useState } from 'react';
import { searchPlaces, fetchPlaceDetails, PlaceSuggestion, PlaceDetails } from '@/lib/google/places';
import { cn } from '@/lib/utils';

interface PlaceSearchProps {
  onSelect: (details: PlaceDetails) => void;
}

export function PlaceSearch({ onSelect }: PlaceSearchProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [selectError, setSelectError] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setSearchError('');
      try {
        const results = await searchPlaces(query);
        setSuggestions(results);
        setOpen(results.length > 0);
      } catch (err) {
        setSuggestions([]);
        setOpen(false);
        console.error('searchPlaces:', err);
        setSearchError('Search unavailable. Check your connection and try again.');
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  async function handleSelect(suggestion: PlaceSuggestion) {
    setOpen(false);
    setQuery(suggestion.mainText);
    setSelectError('');
    setFetching(true);
    try {
      const details = await fetchPlaceDetails(suggestion.placeId);
      if (details) {
        onSelect(details);
      } else {
        setSelectError('Could not load place details. Try again.');
      }
    } catch {
      setSelectError('Could not load place details. Try again.');
    } finally {
      setFetching(false);
    }
  }

  return (
    <div className="relative">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder="Search restaurants, cafés…"
          className={cn(
            'w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-gray-200 bg-white',
            'placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-400'
          )}
        />
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
          {loading || fetching ? (
            <div className="w-4 h-4 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          )}
        </div>
      </div>

      {(searchError || selectError) && (
        <p className="mt-2 text-xs text-red-500">{searchError || selectError}</p>
      )}

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          {suggestions.map((s) => (
            <button
              key={s.placeId}
              onClick={() => handleSelect(s)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 active:bg-gray-100 border-b border-gray-50 last:border-0"
            >
              <p className="text-sm font-medium text-gray-900">{s.mainText}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.secondaryText}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
