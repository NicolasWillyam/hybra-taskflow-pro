"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@/domain/entities/user.entity";
import type { LoginInput } from "@/domain/repositories/auth.repository";
import { tokenStorage } from "@/infrastructure/auth/token-storage";
import { container } from "@/infrastructure/config/container";
import { httpClient } from "@/infrastructure/http/http-client";

export type AuthUser = User;

export interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginInput, redirectTo?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const PUBLIC_AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const isAuthPage = useMemo(
    () => PUBLIC_AUTH_ROUTES.some((route) => pathname?.startsWith(route)),
    [pathname],
  );
  const isAuthPageRef = useRef(isAuthPage);

  useEffect(() => {
    isAuthPageRef.current = isAuthPage;
  }, [isAuthPage]);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    const currentUser = await container.useCases.getCurrentUser.execute();
    setUser(currentUser);
    setIsAuthenticated(true);
    return currentUser;
  }, []);

  const handleForcedLogout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    setIsAuthenticated(false);
    if (!isAuthPage) router.replace("/login");
  }, [isAuthPage, router]);

  const login = useCallback(
    async (payload: LoginInput, redirectTo = "/works") => {
      setIsLoading(true);
      try {
        const result = await container.useCases.login.execute(payload);
        setUser(result.user);
        setIsAuthenticated(true);
        router.replace(redirectTo);
      } finally {
        setIsLoading(false);
      }
    },
    [router],
  );

  const logout = useCallback(async () => {
    try {
      await container.useCases.logout.execute();
    } finally {
      tokenStorage.clear();
      setUser(null);
      setIsAuthenticated(false);
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    httpClient.setUnauthorizedHandler(handleForcedLogout);
  }, [handleForcedLogout]);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      if (!tokenStorage.getAccessToken()) {
        await Promise.resolve();
        if (active) {
          setUser(null);
          setIsAuthenticated(false);
          setIsLoading(false);
          if (!isAuthPageRef.current) router.replace("/login");
        }
        return;
      }

      try {
        const currentUser = await container.useCases.getCurrentUser.execute();
        if (!active) return;
        setUser(currentUser);
        setIsAuthenticated(true);
        // if (isAuthPageRef.current) router.replace("/works");
      } catch {
        if (!active) return;
        tokenStorage.clear();
        setUser(null);
        setIsAuthenticated(false);
        if (!isAuthPageRef.current) router.replace("/login");
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, [router]);

  const value = useMemo(
    () => ({ user, isAuthenticated, isLoading, login, logout, refreshUser }),
    [user, isAuthenticated, isLoading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error("useAuthContext must be used inside AuthProvider");
  return context;
}
