import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { PlaceStatus } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function priceSymbol(level: number | null): string {
  if (!level) return ''; // handles null and 0 (free)
  return '₨'.repeat(level);
}

export function statusLabel(status: PlaceStatus): string {
  const labels: Record<PlaceStatus, string> = {
    want_to_try: 'Want to try',
    planned: 'Planned',
    visited: 'Visited',
  };
  return labels[status];
}

export function statusColor(status: PlaceStatus): string {
  const colors: Record<PlaceStatus, string> = {
    want_to_try: 'bg-rose-50 text-rose-600',
    planned: 'bg-sky-50 text-sky-600',
    visited: 'bg-emerald-50 text-emerald-600',
  };
  return colors[status];
}
