'use client';

import { TopBar } from '@/components/layout/TopBar';
import { useIdentityContext } from '@/context/IdentityContext';
import { usePlaces } from '@/hooks/usePlaces';
import { UserName, USERS } from '@/types';

export default function ProfilePage() {
  const { myName, partnerName, setMyName } = useIdentityContext();
  const { places } = usePlaces();

  const stats = {
    wantToTry: places.filter((p) => p.status === 'want_to_try').length,
    planned: places.filter((p) => p.status === 'planned').length,
    visited: places.filter((p) => p.status === 'visited').length,
    total: places.length,
  };

  const initial = (name: string | null) => name?.[0]?.toUpperCase() ?? '?';

  return (
    <div className="max-w-lg mx-auto">
      <TopBar title="Profile" />

      <div className="px-4 py-5 flex flex-col gap-4">

        {/* Couple card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center justify-center gap-3 mb-5">
            <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center text-xl font-bold text-rose-500 border-2 border-rose-100">
              {initial(myName)}
            </div>
            <svg className="w-5 h-5 text-rose-400 shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z"/>
            </svg>
            <div className="w-14 h-14 rounded-full bg-pink-50 flex items-center justify-center text-xl font-bold text-pink-400 border-2 border-pink-100">
              {initial(partnerName)}
            </div>
          </div>

          <p className="text-center text-sm text-gray-500 mb-4">
            {myName && partnerName ? `${myName} & ${partnerName}'s food map` : 'Your food map'}
          </p>

          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 text-center">Switch to</p>
          <div className="flex gap-2">
            {USERS.map((name) => (
              <button
                key={name}
                onClick={() => setMyName(name as UserName)}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-xl border-2 transition-all active:scale-95 ${
                  myName === name
                    ? 'bg-rose-500 text-white border-rose-500 shadow-sm shadow-rose-200'
                    : 'bg-white text-gray-500 border-gray-200 hover:border-rose-200 hover:text-rose-500'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Food map</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Want to try', value: stats.wantToTry, color: 'text-rose-500', bg: 'bg-rose-50' },
              { label: 'Planned', value: stats.planned, color: 'text-sky-500', bg: 'bg-sky-50' },
              { label: 'Visited', value: stats.visited, color: 'text-emerald-500', bg: 'bg-emerald-50' },
            ].map((s) => (
              <div key={s.label} className={`${s.bg} rounded-2xl p-3 text-center`}>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-gray-400 mt-0.5 leading-tight">{s.label}</p>
              </div>
            ))}
          </div>
          {stats.total > 0 && (
            <p className="text-center text-xs text-gray-300 mt-3">
              {stats.total} places total · {Math.round((stats.visited / stats.total) * 100)}% visited
            </p>
          )}
        </div>

        <p className="text-center text-xs text-gray-300">Synced in real time · data lives in Supabase</p>
      </div>
    </div>
  );
}
