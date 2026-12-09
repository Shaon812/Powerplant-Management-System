"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/lib/api";
import type { AuthUser } from "@/lib/types";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  error: unknown;
  can: (permission: string) => boolean;
  canAny: (permissions: string[]) => boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  reload: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const payload = await apiGet<{ data: { user: AuthUser } }>("/auth/me");
      return payload.data.user;
    },
    retry: false,
    staleTime: 60_000,
    enabled: pathname !== "/login",
  });

  const login = React.useCallback(
    async (email: string, password: string) => {
      const payload = await apiPost<{ data: { user: AuthUser } }>("/auth/login", {
        email,
        password,
      });
      queryClient.setQueryData(["me"], payload.data.user);
      await queryClient.invalidateQueries();
      return payload.data.user;
    },
    [queryClient],
  );

  const logout = React.useCallback(async () => {
    try {
      await apiPost("/auth/logout");
    } finally {
      queryClient.clear();
      router.replace("/login");
    }
  }, [queryClient, router]);

  const logoutAll = React.useCallback(async () => {
    try {
      await apiPost("/auth/logout-all");
    } finally {
      queryClient.clear();
      router.replace("/login");
    }
  }, [queryClient, router]);

  const reload = React.useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["me"] });
  }, [queryClient]);

  const user = meQuery.data ?? null;

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      loading: meQuery.isLoading,
      error: meQuery.error,
      can: (permission: string) =>
        Boolean(user) &&
        (user!.isSuperAdmin ||
          user!.permissions.includes("*") ||
          user!.permissions.includes(permission)),
      canAny: (permissions: string[]) => permissions.some((permission) => {
        if (!user) return false;
        return (
          user.isSuperAdmin || user.permissions.includes("*") || user.permissions.includes(permission)
        );
      }),
      login,
      logout,
      logoutAll,
      reload,
    }),
    [user, meQuery.isLoading, meQuery.error, login, logout, logoutAll, reload],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
