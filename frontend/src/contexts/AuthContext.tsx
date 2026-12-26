import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { clearSession, configureAuth, setAccessToken } from "../services/api/axios";
import * as auth from "../services/auth/auth.service";
import type { User } from "../types";

interface AuthValue {
  user: User | null;
  status: "loading" | "ready" | "error";
  login(email: string, password: string): Promise<void>;
  signup(body: auth.SignupBody): Promise<void>;
  logout(): Promise<void>;
}
export const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthValue["status"]>("loading");

  const reset = useCallback(() => {
    clearSession();
    client.clear();
    setUser(null);
  }, [client]);
  const start = async (token: string) => {
    reset();
    setAccessToken(token);
    setUser(await auth.me());
  };

  useEffect(() => {
    let active = true;
    configureAuth({ refresh: auth.refresh, onExpired: reset });
    (async () => {
      try {
        setAccessToken(await auth.refresh());
        const current = await auth.me();
        if (active) {
          setUser(current);
          setStatus("ready");
        }
      } catch (error) {
        const signedOut = axios.isAxiosError(error) && [401, 404].includes(error.response?.status ?? 0);
        if (active) setStatus(signedOut ? "ready" : "error");
      }
    })();
    return () => {
      active = false;
    };
  }, [reset]);

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        login: async (email, password) => start(await auth.login(email, password)),
        signup: async (body) => start(await auth.signup(body)),
        // Stay signed in if this fails: the HttpOnly cookie would still be valid.
        logout: async () => {
          await auth.logout();
          reset();
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth needs AuthProvider");
  return value;
}
