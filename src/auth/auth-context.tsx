import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getMe, login as loginApi, logout as logoutApi, refreshSession } from "../api/auth.api";
import { setSelectedPgContext } from "../api/client";
import type { AuthUser, LoginRequest, MeResponse } from "../types/auth.types";
import { setSessionExpiredListener } from "./auth-events";
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from "./token-storage";

interface AuthContextValue {
  user: AuthUser | null;
  selectedPgId: string | null;
  selectedPgName: string | null;
  securityDepositEnabled: boolean;
  defaultSecurityDepositAmount: number;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  switchPg: (pgId: string | null, pgName?: string | null, hasDeposit?: boolean, defaultDeposit?: number) => void;
  refreshMe: () => Promise<void>;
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
    organizationId: me.organizationId,
    assignedPgIds: me.assignedPgIds,
    status: me.status,
    securityDepositEnabled: me.tenant?.securityDepositEnabled ?? false,
    defaultSecurityDepositAmount: me.tenant?.defaultSecurityDepositAmount ?? 0,
  };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [selectedPgId, setSelectedPgIdState] = useState<string | null>(null);
  const [selectedPgName, setSelectedPgName] = useState<string | null>(null);
  const [securityDepositEnabled, setSecurityDepositEnabled] = useState(false);
  const [defaultSecurityDepositAmount, setDefaultSecurityDepositAmount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  const switchPg = useCallback((pgId: string | null, pgName?: string | null, hasDeposit?: boolean, defaultDeposit?: number) => {
    setSelectedPgIdState(pgId);
    setSelectedPgName(pgName ?? null);
    setSelectedPgContext(pgId);
    if (hasDeposit !== undefined) {
      setSecurityDepositEnabled(hasDeposit);
    }
    if (defaultDeposit !== undefined) {
      setDefaultSecurityDepositAmount(defaultDeposit);
    }
    // Immediately remove tenant-scoped queries from cache so that
    // data from a previous PG is never shown even for a second
    queryClient.removeQueries({ queryKey: ["members"] });
    queryClient.removeQueries({ queryKey: ["rents"] });
    queryClient.removeQueries({ queryKey: ["expenses"] });
    queryClient.removeQueries({ queryKey: ["rooms"] });
    queryClient.invalidateQueries();
  }, [queryClient]);

  useEffect(() => {
    setSessionExpiredListener(() => {
      queryClient.clear();
      setUser(null);
      switchPg(null);
    });
    return () => setSessionExpiredListener(null);
  }, [queryClient, switchPg]);

  const refreshMe = useCallback(async () => {
    try {
      const me = await getMe();
      const mapped = mapMe(me);
      setUser(mapped);
      setSecurityDepositEnabled(mapped.securityDepositEnabled ?? false);
      setDefaultSecurityDepositAmount(mapped.defaultSecurityDepositAmount ?? 0);
      if (mapped.role !== "ORGANIZATION_OWNER" && mapped.tenantId && !selectedPgId) {
        switchPg(mapped.tenantId, me.tenant?.name ?? null, mapped.securityDepositEnabled, mapped.defaultSecurityDepositAmount);
      }
    } catch {
      // Ignored
    }
  }, [selectedPgId, switchPg]);

  const restoreSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const accessToken = await getAccessToken();
      const refreshToken = await getRefreshToken();
      if (!accessToken || !refreshToken) {
        setUser(null);
        switchPg(null);
        return;
      }

      let meData: MeResponse;
      try {
        meData = await getMe();
      } catch {
        const refreshed = await refreshSession(refreshToken);
        await saveTokens(refreshed.accessToken, refreshToken);
        meData = await getMe();
      }

      const mapped = mapMe(meData);
      setUser(mapped);
      setSecurityDepositEnabled(mapped.securityDepositEnabled ?? false);
      setDefaultSecurityDepositAmount(mapped.defaultSecurityDepositAmount ?? 0);
      if (mapped.role !== "ORGANIZATION_OWNER" && mapped.tenantId) {
        switchPg(mapped.tenantId, meData.tenant?.name ?? null, mapped.securityDepositEnabled, mapped.defaultSecurityDepositAmount);
      }
    } catch {
      await clearTokens();
      queryClient.clear();
      setUser(null);
      switchPg(null);
    } finally {
      setIsLoading(false);
    }
  }, [queryClient, switchPg]);

  const login = useCallback(async (credentials: LoginRequest) => {
    const response = await loginApi(credentials);
    await saveTokens(response.accessToken, response.refreshToken);
    setUser(response.user);
    setSecurityDepositEnabled(response.user.securityDepositEnabled ?? false);
    setDefaultSecurityDepositAmount(response.user.defaultSecurityDepositAmount ?? 0);
    if (response.user.role === "ORGANIZATION_OWNER") {
      switchPg(null, null);
    } else if (response.user.tenantId) {
      switchPg(response.user.tenantId, null, response.user.securityDepositEnabled, response.user.defaultSecurityDepositAmount);
    }
  }, [switchPg]);

  const logout = useCallback(async () => {
    const refreshToken = await getRefreshToken();
    try {
      if (refreshToken) await logoutApi(refreshToken);
    } catch (err) {
      console.warn("Logout API warning:", err);
    } finally {
      await clearTokens();
      queryClient.clear();
      setUser(null);
      switchPg(null);
    }
  }, [queryClient, switchPg]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void restoreSession();
    }, 0);
    return () => clearTimeout(timer);
  }, [restoreSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        selectedPgId,
        selectedPgName,
        securityDepositEnabled,
        defaultSecurityDepositAmount,
        isLoading,
        isAuthenticated: user !== null,
        login,
        logout,
        restoreSession,
        switchPg,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
