import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// Proxying keeps the SameSite=Strict refresh cookie same-origin in development.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { "/api": "http://localhost:5000", "/socket.io": { target: "http://localhost:5000", ws: true } } },
});
