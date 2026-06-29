'use client';

import { useState } from 'react';
import { useIdentityContext } from '@/context/IdentityContext';
import { UserName, USERS } from '@/types';
import { createClient } from '@/lib/supabase/client';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { myName, ready, session, setMyName } = useIdentityContext();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);
    setSent(true);
  }

  function handleSetName(name: UserName) {
    setSaving(true);
    setMyName(name);
  }

  if (!ready) {
    return <div className="min-h-screen bg-white" />;
  }

  if (!session) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-white">
        <div className="w-full max-w-xs text-center">
          <div className="mb-6 flex items-center justify-center gap-1">
            <svg className="w-7 h-7 text-rose-500" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z"/>
            </svg>
            <span className="text-2xl font-bold text-gray-900 tracking-tight">Khajani</span>
          </div>
          <p className="text-gray-500 text-sm mb-8">Your shared food map for the Kathmandu Valley</p>
          {sent ? (
            <p className="text-sm text-gray-600">
              Check your email — we sent a magic link to <strong>{email}</strong>
            </p>
          ) : (
            <form onSubmit={handleSendMagicLink} className="flex flex-col gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 text-gray-900 text-sm placeholder:text-gray-400 focus:outline-none focus:border-rose-300 transition-colors"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-2xl bg-rose-500 text-white font-semibold text-lg hover:bg-rose-600 active:scale-[0.98] transition-all disabled:opacity-60"
              >
                {loading ? 'Sending…' : 'Send magic link'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (!myName) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-white">
        <div className="w-full max-w-xs text-center">
          <div className="mb-6 flex items-center justify-center gap-1">
            <svg className="w-7 h-7 text-rose-500" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z"/>
            </svg>
            <span className="text-2xl font-bold text-gray-900 tracking-tight">Khajani</span>
          </div>
          <p className="text-gray-500 text-sm mb-8">Your shared food map for the Kathmandu Valley</p>
          {saving ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 rounded-full border-2 border-rose-200 border-t-rose-500 animate-spin" />
            </div>
          ) : (
            <>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Who are you?</p>
              <div className="flex flex-col gap-3">
                {USERS.map((name) => (
                  <button
                    key={name}
                    onClick={() => handleSetName(name as UserName)}
                    className="w-full py-4 rounded-2xl border-2 border-rose-100 bg-rose-50 text-rose-700 font-semibold text-lg hover:bg-rose-100 hover:border-rose-300 active:scale-[0.98] transition-all"
                  >
                    {name}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-6">One-time setup · saved to your account</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
