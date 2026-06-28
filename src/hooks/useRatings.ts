'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Rating } from '@/types';
import { useIdentityContext } from '@/context/IdentityContext';

export function useRatings(placeId: string) {
  const { myName, partnerName } = useIdentityContext();
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchRatings = useCallback(async () => {
    const { data } = await supabase
      .from('ratings')
      .select('*')
      .eq('place_id', placeId);
    setRatings(data ?? []);
    setLoading(false);
  }, [placeId]);

  useEffect(() => { fetchRatings(); }, [fetchRatings]);

  const myRating = myName ? (ratings.find((r) => r.user_name === myName) ?? null) : null;
  const partnerRating = partnerName ? (ratings.find((r) => r.user_name === partnerName) ?? null) : null;

  async function upsertRating(stars: number, note: string, visitedDate: string) {
    if (!myName) return;
    await supabase.from('ratings').upsert({
      place_id: placeId,
      user_name: myName,
      stars,
      note: note || null,
      visited_date: visitedDate || null,
    }, { onConflict: 'place_id,user_name' });
    fetchRatings();
  }

  return { ratings, myRating, partnerRating, loading, upsertRating };
}
