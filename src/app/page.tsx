import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AuthGuard } from '@/components/layout/AuthGuard';
import { WishlistRedirect } from '@/components/WishlistRedirect';

export default async function Home() {
  const cookieStore = await cookies();
  if (cookieStore.get('khajani_unlocked')) {
    redirect('/wishlist');
  }
  return (
    <AuthGuard initiallyUnlocked={false}>
      <WishlistRedirect />
    </AuthGuard>
  );
}
