'use client';

import dynamic from 'next/dynamic';
import { TopBar } from '@/components/layout/TopBar';
import { usePlaces } from '@/hooks/usePlaces';
import { Skeleton } from '@/components/ui/Skeleton';

const KhajaniMap = dynamic(
  () => import('@/components/map/KhajaniMap').then((m) => m.KhajaniMap),
  {
    ssr: false,
    loading: () => <Skeleton className="w-full h-full rounded-none" />,
  }
);

export default function MapPage() {
  const { places } = usePlaces();

  return (
    <div className="flex flex-col h-[calc(100dvh-5rem-env(safe-area-inset-bottom,0px))]">
      <TopBar title="Map" />
      <div className="flex-1 relative overflow-hidden">
        <KhajaniMap places={places} />
      </div>
    </div>
  );
}
