'use client';

import { cn } from '@/lib/utils';

interface DatePickerProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  className?: string;
}

export function DatePicker({ label, value, onChange, min, max, className }: DatePickerProps) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-white',
          'focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent'
        )}
      />
    </div>
  );
}
