import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

// The auth module supplies these once the controller contract is known.
type Refresh = () => Promise<string>;
let refresh: Refresh | null = null;
let onExpired: () => void = () => {};
let accessToken: string | null = null; // memory only
let session = 0;
let pending: Promise<string> | null = null;

export function configureAuth(handlers: { refresh: Refresh; onExpired: () => void }) {
  ({ refresh, onExpired } = handlers);
}
export function setAccessToken(token: string) {
  accessToken = token;
}
export function clearSession() {
  session += 1;
  accessToken = null;
  pending = null;
}

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

type Retriable = InternalAxiosRequestConfig & { retried?: boolean };
const PUBLIC = /\/auth\/(signup|login|refresh|logout)$/;

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as Retriable | undefined;
  if (error.response?.status !== 401 || !config || config.retried || !refresh || PUBLIC.test(config.url ?? "")) {
    throw error;
  }
  config.retried = true;
  const started = session;

  // A late 401 for an old token only needs a retry.
  const stale = accessToken !== null && config.headers.Authorization !== `Bearer ${accessToken}`;
  if (!stale) {
    if (!pending) {
      const request: Promise<string> = refresh().finally(() => {
        if (pending === request) pending = null;
      });
      pending = request;
    }
    try {
      const token = await pending;
      if (started !== session) throw error; // logged out meanwhile
      accessToken = token;
    } catch {
      if (started === session) {
        clearSession();
        onExpired();
      }
      throw error;
    }
  }
  return api(config);
});

export function getErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) return "Something went wrong. Try again.";
  if (!error.response) return "Can't reach the server. Check your connection.";
  const { status, data } = error.response;
  const sent = (data as { message?: string } | undefined)?.message;
  if (status < 500 && sent) return sent;
  const messages: Record<number, string> = {
    400: "Check the details you entered.",
    401: "Sign in to continue.",
    403: "You don't have permission to do that.",
    404: "That item wasn't found.",
    409: "That conflicts with existing data.",
  };
  return messages[status] ?? "The server had a problem. Try again.";
}
export function getAccessToken() {
  return accessToken;
}
