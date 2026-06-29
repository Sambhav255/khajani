'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface ToastProps {
  message: string;
  type?: 'error' | 'success';
  onDismiss: () => void;
}

export function Toast({ message, type = 'error', onDismiss }: ToastProps) {
  const onDismissRef = useRef(onDismiss);
  useEffect(() => { onDismissRef.current = onDismiss; });

  // Timer starts once on mount — ref always has latest callback so re-renders don't reset it
  useEffect(() => {
    const t = setTimeout(() => onDismissRef.current(), 3500);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className={cn(
        'fixed bottom-24 left-4 right-4 z-[100] max-w-lg mx-auto px-4 py-3 rounded-2xl',
        'text-sm font-medium shadow-xl text-center',
        'animate-in slide-in-from-bottom-2 duration-200',
        type === 'error' ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'
      )}
    >
      {message}
    </div>
  );
}
