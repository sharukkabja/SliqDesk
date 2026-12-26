import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { io } from "socket.io-client";
import { toast } from "sonner";
import { api, getAccessToken } from "../services/api/axios";
import type { Notification } from "../types";

export function useNotificationSocket() {
  const client = useQueryClient();
  useEffect(() => {
    let retry: number | undefined;
    let stopped = false;
    const socket = io(new URL(import.meta.env.VITE_API_URL ?? "/api", location.origin).origin, {
      auth: (send) => send({ token: getAccessToken() }), // read the latest token on every attempt
    });
    // Also catches anything missed while disconnected.
    socket.on("connect", () => void client.invalidateQueries({ queryKey: ["notifications"] }));
    socket.on("notification:new", (n: Notification) => {
      toast(n.title, { description: n.message });
      for (const key of ["notifications", "tickets", "ticket", "dashboard"])
        void client.invalidateQueries({ queryKey: [key] });
    });
    // A rejected handshake is not retried by Socket.IO. An expired token is refreshed by the HTTP call.
    socket.on("connect_error", () => {
      if (socket.active) return;
      window.clearTimeout(retry);
      retry = window.setTimeout(async () => {
        await api.get("/auth/me").catch(() => {});
        if (!stopped) socket.connect();
      }, 5000);
    });
    return () => {
      stopped = true;
      window.clearTimeout(retry);
      socket.disconnect();
    };
  }, [client]);
}
