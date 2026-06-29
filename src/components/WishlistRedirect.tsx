'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function WishlistRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/wishlist');
  }, [router]);
  return null;
}
