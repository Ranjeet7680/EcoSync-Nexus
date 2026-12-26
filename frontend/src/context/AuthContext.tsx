import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, setSessionToken } from "../lib/api";
import {
  isFirebaseConfigured,
  signOutFirebase,
  subscribeFirebaseAuth,
  type FirebaseUserSummary,
} from "../lib/firebase";

export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_verified: boolean;
  photoURL?: string | null;
  provider?: string;
}

export interface AuthSessionItem {
  id: string;
  user_agent: string;
  created_utc: string;
  expires_utc: string;
  is_current: boolean;
}

interface AuthMeResponse {
  authenticated: boolean;
  current_session_id?: string;
  user: AuthUser | null;
  sessions: AuthSessionItem[];
}

interface AuthContextValue {
  authenticated: boolean;
  user: AuthUser | null;
  firebaseUser: FirebaseUserSummary | null;
  firebaseReady: boolean;
  sessions: AuthSessionItem[];
  isLoading: boolean;
  applyAuthSession: (token: string) => Promise<void>;
  logout: () => Promise<void>;
  revokeSession: (sessionId: string) => Promise<void>;
  refreshAuth: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const qc = useQueryClient();
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUserSummary | null>(null);

  useEffect(() => {
    return subscribeFirebaseAuth((fbUser) => {
      setFirebaseUser(fbUser);
    });
  }, []);

  const meQuery = useQuery({
    queryKey: ["auth-me"],
    queryFn: () => apiFetch<AuthMeResponse>("/api/auth/me"),
    retry: 0,
  });

  const applyAuthSession = useCallback(
    async (token: string) => {
      setSessionToken(token);
      await qc.invalidateQueries({ queryKey: ["auth-me"] });
    },
    [qc],
  );

  const logout = useCallback(async () => {
    await signOutFirebase();
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore if already logged out
    }
    setSessionToken(null);
    setFirebaseUser(null);
    await qc.invalidateQueries({ queryKey: ["auth-me"] });
  }, [qc]);

  const revokeSession = useCallback(
    async (sessionId: string) => {
      await apiFetch(`/api/auth/sessions/${sessionId}/revoke`, { method: "POST" });
      await qc.invalidateQueries({ queryKey: ["auth-me"] });
    },
    [qc],
  );

  const refreshAuth = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["auth-me"] });
  }, [qc]);

  const apiUser = meQuery.data?.user || null;
  const resolvedUser: AuthUser | null = firebaseUser
    ? {
        id: firebaseUser.uid,
        full_name: firebaseUser.full_name,
        email: firebaseUser.email,
        role: apiUser?.role || "admin",
        is_verified: Boolean(firebaseUser.emailVerified),
        photoURL: firebaseUser.photoURL,
        provider: firebaseUser.provider || "firebase",
      }
    : apiUser;

  const isAuthenticated = Boolean(firebaseUser || meQuery.data?.authenticated);

  return (
    <AuthContext.Provider
      value={{
        authenticated: isAuthenticated,
        user: resolvedUser,
        firebaseUser,
        firebaseReady: isFirebaseConfigured,
        sessions: meQuery.data?.sessions || [],
        isLoading: meQuery.isLoading,
        applyAuthSession,
        logout,
        revokeSession,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
