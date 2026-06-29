'use client';

import { useId, useState } from 'react';
import { cn } from '@/lib/utils';

const PATH = 'M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  readOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function StarRating({ value, onChange, readOnly = false, size = 'md', className }: StarRatingProps) {
  const uid = useId();
  const [hovered, setHovered] = useState(0);

  const sizeClass = { sm: 'w-4 h-4', md: 'w-5 h-5', lg: 'w-7 h-7' }[size];
  const display = readOnly ? value : (hovered || value);

  return (
    <div className={cn('flex gap-0.5', className)}>
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = display >= star ? 'full' : display >= star - 0.5 ? 'half' : 'empty';
        const clipId = `${uid}-${star}`;

        return (
          <div key={star} className={cn('relative shrink-0', sizeClass)}>
            <svg viewBox="0 0 24 24" className="w-full h-full pointer-events-none" aria-hidden="true">
              {fill === 'half' && (
                <defs>
                  <clipPath id={clipId}>
                    <rect x="0" y="0" width="12" height="24" />
                  </clipPath>
                </defs>
              )}
              {/* Base star — full amber or gray outline */}
              <path
                d={PATH}
                fill={fill === 'full' ? '#f59e0b' : 'none'}
                stroke={fill === 'empty' || fill === 'half' ? '#d1d5db' : '#f59e0b'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Amber left-half overlay (only for half-fill) */}
              {fill === 'half' && (
                <path
                  d={PATH}
                  fill="#f59e0b"
                  stroke="#f59e0b"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  clipPath={`url(#${clipId})`}
                />
              )}
            </svg>
            {!readOnly && (
              <>
                <button
                  type="button"
                  onClick={() => onChange?.(star - 0.5)}
                  onMouseEnter={() => setHovered(star - 0.5)}
                  onMouseLeave={() => setHovered(0)}
                  className="absolute inset-y-0 left-0 w-1/2 focus-visible:outline-none"
                  aria-label={`Rate ${star - 0.5} stars`}
                />
                <button
                  type="button"
                  onClick={() => onChange?.(star)}
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  className="absolute inset-y-0 right-0 w-1/2 focus-visible:outline-none"
                  aria-label={`Rate ${star} stars`}
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
