import type { User } from "../../types";
import { api } from "../api/axios";

interface Ok<T> {
  success: true;
  data: T;
}
export interface SignupBody {
  organizationName: string;
  name: string;
  email: string;
  password: string;
}

// Refresh tokens rotate and a reused one clears the cookie, so calls must not overlap, even across tabs.
function locked<T>(task: () => Promise<T>): Promise<T> {
  return navigator.locks ? (navigator.locks.request("sliqdesk-auth", task) as Promise<T>) : task();
}
let inflight: Promise<string> | undefined;
export function refresh(): Promise<string> {
  return (inflight ??= locked(
    async () => (await api.post<Ok<{ accessToken: string }>>("/auth/refresh")).data.data.accessToken,
  ).finally(() => {
    inflight = undefined;
  }));
}
export const login = async (email: string, password: string) =>
  (await api.post<Ok<{ accessToken: string }>>("/auth/login", { email, password })).data.data.accessToken;
export const signup = async (body: SignupBody) =>
  (await api.post<Ok<{ accessToken: string }>>("/auth/signup", body)).data.data.accessToken;
export const me = async () => (await api.get<Ok<{ user: User }>>("/auth/me")).data.data.user;
export const logout = () => locked(() => api.post("/auth/logout"));
