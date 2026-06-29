import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  if (!request.cookies.get('khajani_unlocked')) {
    return NextResponse.redirect(new URL('/', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/wishlist',
    '/map',
    '/add',
    '/profile',
    '/upcoming',
    '/places/:path*',
  ],
};
