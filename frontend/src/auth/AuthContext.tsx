import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { onSessionChange, refreshSession, setAccessToken } from "../api/client";
import { authApi } from "../api/endpoints";
import type { AuthResponse, User } from "../api/types";
import { AuthContext, type AuthContextValue, type AuthStatus } from "./authContextValue";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUserState] = useState<User | null>(null);

  const apply = useCallback((session: AuthResponse | null) => {
    setAccessToken(session?.accessToken ?? null);
    setUserState(session?.user ?? null);
    setStatus(session ? "authenticated" : "anonymous");
  }, []);

  // Restore the session from the refresh cookie on first load, and follow later refreshes.
  useEffect(() => {
    const unsubscribe = onSessionChange((session) => {
      if (!session) queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "events" });
      apply(session);
    });
    void refreshSession().then((session) => {
      if (!session) apply(null);
    });
    return unsubscribe;
  }, [apply, queryClient]);

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await authApi.login({ email, password });
      queryClient.clear();
      apply(session);
      return session.user;
    },
    [apply, queryClient],
  );

  const register = useCallback<AuthContextValue["register"]>(
    async (input) => {
      const session = await authApi.register(input);
      queryClient.clear();
      apply(session);
      return session.user;
    },
    [apply, queryClient],
  );

  const clear = useCallback(() => {
    apply(null);
    queryClient.clear();
  }, [apply, queryClient]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clear();
    }
  }, [clear]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      login,
      register,
      logout,
      clear,
      setUser: setUserState,
      setToken: (token: string) => setAccessToken(token),
    }),
    [status, user, login, register, logout, clear],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
