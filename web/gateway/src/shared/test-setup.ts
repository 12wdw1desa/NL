/** Test setup for the sites' components (vite.config.ts, test.setupFiles). */

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library unmounts after each test only when the runner has global
// hooks; Vitest's are imported, so register the cleanup here.
afterEach(() => {
  cleanup();
  localStorage.clear();
  location.hash = "";
});

// jsdom has no ResizeObserver, which Radix uses to measure triggers.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
