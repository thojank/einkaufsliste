import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": import.meta.dirname } },
  test: { testTimeout: 20_000, hookTimeout: 40_000 },
});
