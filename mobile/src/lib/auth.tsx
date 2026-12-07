import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "./api";
import { clearAuthToken, getAuthToken, saveAuthToken } from "./storage";

export interface AuthUser {
  loggedIn: boolean;
  wa: string | null;
  name: string;
  profile: Record<string, any> | null;
}

interface AuthContextValue {
  user: AuthUser;
  loading: boolean;
  refreshSession: () => Promise<void>;
  signInWithToken: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const EMPTY_USER: AuthUser = {
  loggedIn: false,
  wa: null,
  name: "",
  profile: null,
};

const AuthContext = createContext<AuthContextValue>({
  user: EMPTY_USER,
  loading: true,
  refreshSession: async () => {},
  signInWithToken: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser>(EMPTY_USER);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const token = await getAuthToken();
      if (!token) {
        setUser(EMPTY_USER);
        return;
      }
      const me = await apiFetch<AuthUser>("/api/auth/me");
      if (me?.loggedIn) {
        setUser(me);
      } else {
        await clearAuthToken();
        setUser(EMPTY_USER);
      }
    } catch {
      setUser(EMPTY_USER);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const signInWithToken = useCallback(
    async (token: string) => {
      await saveAuthToken(token);
      const me = await apiFetch<AuthUser>("/api/auth/me").catch(() => null);
      if (me?.loggedIn) {
        setUser(me);
        setLoading(false);
        return;
      }
      await clearAuthToken();
      setUser(EMPTY_USER);
      setLoading(false);
      throw new Error(
        "Token sesi ditolak oleh server (kampuskita.my.id perlu deploy backend auth mobile terbaru)."
      );
    },
    []
  );

  const signOut = useCallback(async () => {
    await clearAuthToken();
    setUser(EMPTY_USER);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshSession, signInWithToken, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
