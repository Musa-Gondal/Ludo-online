import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api/api";

export type User = {
  id: string;
  username: string;
  dob: string;
  coins: number;
  total_played: number;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  signup: (payload: { username: string; password: string; confirmPassword: string; dob: string }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  updateProfile: (payload: {
    username?: string;
    dob?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: User }>("/api/auth/me");
      setUser(data.user);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (username: string, password: string) => {
    const data = await apiFetch<{ user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    setUser(data.user);
  }, []);

  const signup = useCallback(
    async (payload: { username: string; password: string; confirmPassword: string; dob: string }) => {
      const data = await apiFetch<{ user: User }>("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setUser(data.user);
    },
    []
  );

  const logout = useCallback(async () => {
    await apiFetch<{ message: string }>("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (payload: { username?: string; dob?: string; currentPassword?: string; newPassword?: string }) => {
      const data = await apiFetch<{ user: User }>("/api/auth/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setUser(data.user);
    },
    []
  );

  const value = useMemo(
    () => ({ user, loading, login, signup, logout, refresh, updateProfile }),
    [user, loading, login, signup, logout, refresh, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
