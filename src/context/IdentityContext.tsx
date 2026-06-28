'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { UserName, USERS } from '@/types';

interface IdentityContextValue {
  myName: UserName | null;
  partnerName: UserName | null;
  ready: boolean;
  setMyName: (name: UserName) => void;
}

const IdentityContext = createContext<IdentityContextValue>({
  myName: null,
  partnerName: null,
  ready: false,
  setMyName: () => {},
});

const STORAGE_KEY = 'khajani_identity';

export function IdentityProvider({ children }: { children: React.ReactNode }) {
  const [myName, setMyNameState] = useState<UserName | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as UserName | null;
    if (stored && USERS.includes(stored)) {
      setMyNameState(stored);
    }
    setReady(true);
  }, []);

  function setMyName(name: UserName) {
    localStorage.setItem(STORAGE_KEY, name);
    setMyNameState(name);
  }

  const partnerName = myName === 'Sambhav' ? 'Sharbani' : myName === 'Sharbani' ? 'Sambhav' : null;

  return (
    <IdentityContext.Provider value={{ myName, partnerName, ready, setMyName }}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentityContext() {
  return useContext(IdentityContext);
}
