import { cookies } from 'next/headers';
import crypto from 'crypto';

function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  } catch {
    return false;
  }
}

export async function GET() {
  const cookieStore = await cookies();
  if (!cookieStore.get('khajani_unlocked')) {
    return Response.json({ ok: false }, { status: 401 });
  }
  return Response.json({ ok: true });
}

export async function POST(request: Request) {
  const envPin = process.env.KHAJANI_PIN;
  if (!envPin) {
    return Response.json({ error: 'PIN not configured' }, { status: 500 });
  }

  let body: { pin?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid body' }, { status: 400 });
  }

  if (!body.pin || !safeCompare(body.pin, envPin)) {
    return Response.json({ error: 'Wrong PIN' }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set('khajani_unlocked', '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  });

  return Response.json({ ok: true });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete('khajani_unlocked');
  return Response.json({ ok: true });
}
