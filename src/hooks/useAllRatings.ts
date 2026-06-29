'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface RatingSummary {
  place_id: string;
  user_name: string;
  stars: number;
}

export function useAllRatings() {
  const supabase = useRef(createClient()).current;
  const [ratings, setRatings] = useState<RatingSummary[]>([]);

  const fetchAll = useCallback(async () => {
    const { data } = await supabase
      .from('ratings')
      .select('place_id, user_name, stars');
    setRatings(data ?? []);
  }, [supabase]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    const channel = supabase
      .channel('khajani-all-ratings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ratings' }, fetchAll)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [supabase, fetchAll]);

  return ratings;
}
