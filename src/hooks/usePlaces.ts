'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Place, PlaceStatus, AddPlaceInput } from '@/types';

export function usePlaces() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchPlaces = useCallback(async () => {
    const { data } = await supabase
      .from('places')
      .select('*')
      .order('created_at', { ascending: false });
    setPlaces(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  // Realtime subscription — keeps both devices in sync
  useEffect(() => {
    const channel = supabase
      .channel('places-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'places' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setPlaces((prev) => [payload.new as Place, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setPlaces((prev) =>
              prev.map((p) => (p.id === payload.new.id ? (payload.new as Place) : p))
            );
          } else if (payload.eventType === 'DELETE') {
            setPlaces((prev) => prev.filter((p) => p.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  async function addPlace(input: AddPlaceInput): Promise<Place | null> {
    const { data, error } = await supabase
      .from('places')
      .insert(input)
      .select()
      .single();
    if (error) { console.error(error); return null; }
    return data;
  }

  async function updateStatus(placeId: string, status: PlaceStatus) {
    const updates: Partial<Place> = { status };
    if (status === 'visited' || status === 'want_to_try') updates.planned_date = null;
    await supabase.from('places').update(updates).eq('id', placeId);
  }

  async function setPlannedDate(placeId: string, date: string | null) {
    const updates: Partial<Place> = { planned_date: date };
    updates.status = date ? 'planned' : 'want_to_try';
    await supabase.from('places').update(updates).eq('id', placeId);
  }

  async function updatePlace(placeId: string, updates: Partial<Place>) {
    await supabase.from('places').update(updates).eq('id', placeId);
  }

  async function deletePlace(placeId: string) {
    await supabase.from('places').delete().eq('id', placeId);
  }

  return { places, loading, addPlace, updateStatus, setPlannedDate, updatePlace, deletePlace, refetch: fetchPlaces };
}
