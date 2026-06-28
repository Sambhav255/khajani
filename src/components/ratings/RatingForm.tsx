'use client';

import { useState } from 'react';
import { StarRating } from '@/components/ui/StarRating';
import { Textarea } from '@/components/ui/Textarea';
import { DatePicker } from '@/components/ui/DatePicker';
import { Button } from '@/components/ui/Button';
import { Rating } from '@/types';

interface RatingFormProps {
  existing: Rating | null;
  onSave: (stars: number, note: string, visitedDate: string) => Promise<void>;
}

export function RatingForm({ existing, onSave }: RatingFormProps) {
  const today = new Date().toISOString().split('T')[0];
  const [stars, setStars] = useState(existing?.stars ?? 0);
  const [note, setNote] = useState(existing?.note ?? '');
  const [visitedDate, setVisitedDate] = useState(existing?.visited_date ?? today);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!stars) return;
    setSaving(true);
    await onSave(stars, note, visitedDate);
    setSaving(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Your rating</p>
        <StarRating value={stars} onChange={setStars} size="lg" />
      </div>

      <DatePicker
        label="When did you go?"
        value={visitedDate}
        onChange={setVisitedDate}
        max={today}
      />

      <Textarea
        label="Notes (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Best momos in Patan, too loud on weekends…"
        rows={3}
      />

      <Button onClick={handleSave} disabled={saving || !stars} className="w-full">
        {saving ? 'Saving…' : (existing ? 'Update rating' : 'Save rating')}
      </Button>
    </div>
  );
}
