'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { UserName, USERS } from '@/types';

const STORAGE_KEY = 'khajani_identity';

interface IdentityContextValue {
  myName: UserName | null;
  partnerName: UserName | null;
  ready: boolean;
  setMyName: (name: UserName) => void;
  clearIdentity: () => void;
}

const IdentityContext = createContext<IdentityContextValue>({
  myName: null,
  partnerName: null,
  ready: false,
  setMyName: () => {},
  clearIdentity: () => {},
});

export function IdentityProvider({ children }: { children: React.ReactNode }) {
  const [myName, setMyNameState] = useState<UserName | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as UserName | null;
    if (stored && (USERS as readonly string[]).includes(stored)) {
      setMyNameState(stored);
    }
    setReady(true);
  }, []);

  function setMyName(name: UserName) {
    localStorage.setItem(STORAGE_KEY, name);
    setMyNameState(name);
  }

  function clearIdentity() {
    localStorage.removeItem(STORAGE_KEY);
    setMyNameState(null);
  }

  const partnerName =
    myName === 'Sambhav' ? 'Sharbani' : myName === 'Sharbani' ? 'Sambhav' : null;

  return (
    <IdentityContext.Provider value={{ myName, partnerName, ready, setMyName, clearIdentity }}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentityContext() {
  return useContext(IdentityContext);
}
