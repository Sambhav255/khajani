import { AuthGuard } from '@/components/layout/AuthGuard';
import { BottomNav } from '@/components/layout/BottomNav';

export const dynamic = 'force-dynamic';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard initiallyUnlocked={true}>
      <div className="min-h-screen pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
        {children}
      </div>
      <BottomNav />
    </AuthGuard>
  );
}
