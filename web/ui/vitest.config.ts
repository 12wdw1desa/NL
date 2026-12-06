import { defineConfig } from "vitest/config";

// The components render into a simulated DOM.
export default defineConfig({
  test: { environment: "jsdom" },
});
