import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    proxy: {
      "/api": { target: "http://localhost:8800", changeOrigin: true },
      "/ws": { target: "ws://localhost:8800", ws: true },
    },
  },
  build: { outDir: "dist", emptyOutDir: true },
});
