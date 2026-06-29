'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Rating } from '@/types';
import { useIdentityContext } from '@/context/IdentityContext';

export function useRatings(placeId: string) {
  const { myName, partnerName } = useIdentityContext();
  const supabase = useRef(createClient()).current;
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRatings = useCallback(async () => {
    const { data } = await supabase
      .from('ratings')
      .select('*')
      .eq('place_id', placeId);
    setRatings(data ?? []);
    setLoading(false);
  }, [placeId, supabase]);

  useEffect(() => { fetchRatings(); }, [fetchRatings]);

  // Realtime subscription — so partner's rating shows up live
  useEffect(() => {
    const channel = supabase
      .channel(`khajani-ratings-${placeId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ratings', filter: `place_id=eq.${placeId}` },
        () => fetchRatings()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [placeId, supabase, fetchRatings]);

  const myRating = myName ? (ratings.find((r) => r.user_name === myName) ?? null) : null;
  const partnerRating = partnerName ? (ratings.find((r) => r.user_name === partnerName) ?? null) : null;

  async function upsertRating(stars: number, note: string, visitedDate: string): Promise<string | null> {
    if (!myName) return 'No identity set — pick Sambhav or Sharbani first.';
    const { error } = await supabase.from('ratings').upsert({
      place_id: placeId,
      user_name: myName,
      stars,
      note: note || null,
      visited_date: visitedDate || null,
    }, { onConflict: 'place_id,user_name' });
    if (error) {
      console.error('upsertRating:', error);
      return error.message;
    }
    fetchRatings();
    return null;
  }

  return { ratings, myRating, partnerRating, loading, upsertRating };
}
