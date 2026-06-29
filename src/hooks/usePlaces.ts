'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Place, PlaceStatus, AddPlaceInput } from '@/types';

export function usePlaces() {
  const supabase = useRef(createClient()).current;
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPlaces = useCallback(async () => {
    const { data } = await supabase
      .from('places')
      .select('*')
      .order('created_at', { ascending: false });
    setPlaces(data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  // Realtime subscription — keeps both devices in sync
  useEffect(() => {
    const channel = supabase
      .channel('khajani-places')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'places' },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          if (payload.eventType === 'INSERT') {
            setPlaces((prev) =>
              prev.some((p) => p.id === (payload.new as Place).id)
                ? prev
                : [payload.new as Place, ...prev]
            );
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
  }, [supabase]);

  async function addPlace(input: AddPlaceInput): Promise<Place | null> {
    const { data, error } = await supabase
      .from('places')
      .insert(input)
      .select()
      .single();
    if (error) { console.error('addPlace:', error); return null; }
    return data;
  }

  async function updateStatus(placeId: string, status: PlaceStatus): Promise<boolean> {
    const updates: Partial<Place> = { status };
    if (status === 'visited' || status === 'want_to_try') updates.planned_date = null;
    // Optimistic update — UI responds immediately regardless of realtime
    setPlaces((prev) => prev.map((p) => p.id === placeId ? { ...p, ...updates } : p));
    const { error } = await supabase.from('places').update(updates).eq('id', placeId);
    if (error) {
      console.error('updateStatus:', error);
      fetchPlaces(); // revert on failure
      return false;
    }
    return true;
  }

  async function setPlannedDate(placeId: string, date: string | null): Promise<boolean> {
    const updates: Partial<Place> = {
      planned_date: date,
      status: date ? 'planned' : 'want_to_try',
    };
    setPlaces((prev) => prev.map((p) => p.id === placeId ? { ...p, ...updates } : p));
    const { error } = await supabase.from('places').update(updates).eq('id', placeId);
    if (error) {
      console.error('setPlannedDate:', error);
      fetchPlaces();
      return false;
    }
    return true;
  }

  async function updatePlace(placeId: string, updates: Partial<Place>): Promise<boolean> {
    setPlaces((prev) => prev.map((p) => p.id === placeId ? { ...p, ...updates } : p));
    const { error } = await supabase.from('places').update(updates).eq('id', placeId);
    if (error) { console.error('updatePlace:', error); fetchPlaces(); return false; }
    return true;
  }

  async function deletePlace(placeId: string): Promise<boolean> {
    const { error } = await supabase.from('places').delete().eq('id', placeId);
    if (error) { console.error('deletePlace:', error); return false; }
    setPlaces((prev) => prev.filter((p) => p.id !== placeId));
    return true;
  }

  return { places, loading, addPlace, updateStatus, setPlannedDate, updatePlace, deletePlace, refetch: fetchPlaces };
}
