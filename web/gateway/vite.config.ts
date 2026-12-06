import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The gateway's two sites (UI design note, section 8). Each is its own page,
// so the build has one entry per site; the gateway embeds dist/ and serves
// user.html on the user site's port and admin.html on the admin site's.
// In development both pages share one server: /user.html and /admin.html.
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: {
    port: 1430,
    strictPort: true,
  },
  build: {
    target: "es2022",
    sourcemap: false,
    reportCompressedSize: false,
    rollupOptions: {
      input: {
        user: resolve(import.meta.dirname, "user.html"),
        admin: resolve(import.meta.dirname, "admin.html"),
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/shared/test-setup.ts"],
  },
});
