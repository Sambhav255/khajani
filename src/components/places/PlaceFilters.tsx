'use client';

import { PlaceStatus } from '@/types';
import { cn } from '@/lib/utils';

const KATHMANDU_AREAS = [
  'All areas',
  'Thamel',
  'Lazimpat',
  'Jhamsikhel',
  'Patan',
  'Dillibazaar',
  'Boudha',
  'Maharajgunj',
  'Baneshwor',
  'Other',
];

type SortOption = 'newest' | 'oldest' | 'google_rating' | 'name';

interface PlaceFiltersProps {
  activeStatus: PlaceStatus | 'all';
  onStatusChange: (status: PlaceStatus | 'all') => void;
  activeArea: string;
  onAreaChange: (area: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
}

const statusOptions: { value: PlaceStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'want_to_try', label: '❤ Want to try' },
  { value: 'planned', label: 'Planned' },
  { value: 'visited', label: 'Visited' },
];

export function PlaceFilters({
  activeStatus,
  onStatusChange,
  activeArea,
  onAreaChange,
  sortBy,
  onSortChange,
}: PlaceFiltersProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* Status chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {statusOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onStatusChange(opt.value)}
            className={cn(
              'shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
              activeStatus === opt.value
                ? 'bg-rose-500 text-white'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Area + sort row */}
      <div className="flex gap-2">
        <select
          value={activeArea}
          onChange={(e) => onAreaChange(e.target.value)}
          className="flex-1 text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-rose-400"
        >
          {KATHMANDU_AREAS.map((area) => (
            <option key={area} value={area}>{area}</option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className="flex-1 text-xs px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-rose-400"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="google_rating">Google rating</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>
    </div>
  );
}
