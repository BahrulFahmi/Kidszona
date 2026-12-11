"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { repo } from "./repo";
import type { Profile } from "./types";

interface AuthState {
  profile: Profile | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setProfile(await repo.getProfile());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const load = () =>
      repo
        .getProfile()
        .then((p) => alive && setProfile(p))
        .catch(() => alive && setProfile(null))
        .finally(() => alive && setLoading(false));
    void load();
    const off = repo.onAuthChange(() => void load());
    return () => {
      alive = false;
      off();
    };
  }, []);

  const signOut = useCallback(async () => {
    await repo.signOut();
    setProfile(null);
  }, []);

  return <AuthContext.Provider value={{ profile, loading, refresh, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus di dalam AuthProvider");
  return ctx;
}
