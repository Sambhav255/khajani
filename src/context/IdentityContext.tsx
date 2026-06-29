'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { UserName } from '@/types';

interface IdentityContextValue {
  myName: UserName | null;
  partnerName: UserName | null;
  ready: boolean;
  setMyName: (name: UserName) => void;
  session: Session | null;
  signOut: () => Promise<void>;
}

const IdentityContext = createContext<IdentityContextValue>({
  myName: null,
  partnerName: null,
  ready: false,
  setMyName: () => {},
  session: null,
  signOut: async () => {},
});

export function IdentityProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getSession().then(
      (result: { data: { session: Session | null }; error: unknown }) => {
        setSession(result.data.session);
        setReady(true);
      }
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, currentSession: Session | null) => {
      setSession(currentSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  function setMyName(name: UserName) {
    const supabase = createClient();
    supabase.auth.updateUser({ data: { khajani_name: name } });
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
  }

  const myName =
    (session?.user.user_metadata.khajani_name as UserName | undefined) ?? null;
  const partnerName =
    myName === 'Sambhav' ? 'Sharbani' : myName === 'Sharbani' ? 'Sambhav' : null;

  return (
    <IdentityContext.Provider value={{ myName, partnerName, ready, setMyName, session, signOut }}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentityContext() {
  return useContext(IdentityContext);
}
