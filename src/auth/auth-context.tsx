import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getMe, login as loginApi, logout as logoutApi, refreshSession } from "../api/auth.api";
import type { AuthUser, LoginRequest, MeResponse } from "../types/auth.types";
import { setSessionExpiredListener } from "./auth-events";
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from "./token-storage";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapMe(me: MeResponse): AuthUser {
  return {
    id: me.userId,
    name: me.name,
    email: me.email,
    phone: me.phone,
    role: me.role,
    tenantId: me.tenantId,
    status: me.status,
  };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    setSessionExpiredListener(() => {
      queryClient.clear();
      setUser(null);
    });
    return () => setSessionExpiredListener(null);
  }, [queryClient]);

  const restoreSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const accessToken = await getAccessToken();
      const refreshToken = await getRefreshToken();
      if (!accessToken || !refreshToken) {
        setUser(null);
        return;
      }

      try {
        setUser(mapMe(await getMe()));
      } catch {
        const refreshed = await refreshSession(refreshToken);
        await saveTokens(refreshed.accessToken, refreshToken);
        setUser(mapMe(await getMe()));
      }
    } catch {
      await clearTokens();
      queryClient.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [queryClient]);

  const login = useCallback(async (credentials: LoginRequest) => {
    const response = await loginApi(credentials);
    await saveTokens(response.accessToken, response.refreshToken);
    setUser(response.user);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = await getRefreshToken();
    try {
      if (refreshToken) await logoutApi(refreshToken);
    } finally {
      await clearTokens();
      queryClient.clear();
      setUser(null);
    }
  }, [queryClient]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void restoreSession();
    }, 0);
    return () => clearTimeout(timer);
  }, [restoreSession]);

  return <AuthContext.Provider value={{ user, isLoading, isAuthenticated: user !== null, login, logout, restoreSession }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
