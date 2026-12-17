import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

// The app is served by the Worker under /app/ (same origin as the API, so no CORS).
export default defineConfig({
  base: "/app/",
  plugins: [preact()],
  build: { outDir: "../backend/public/app", emptyOutDir: true, target: "es2022" },
  server: { proxy: { "^/(sync|auth|me|couple|moods|diary|events|cosmos|games|stats|memories|places|addresses|period|notes|trips|reactions|avatar|health)(/|$)": "http://127.0.0.1:8787" } },
});
