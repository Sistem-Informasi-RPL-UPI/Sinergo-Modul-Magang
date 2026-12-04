import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": projectRoot,
    },
  },
  test: {
    environment: "node",
    setupFiles: ["./tests/setup.ts"],
    include: [
      "features/**/__tests__/**/*.test.ts",
      "libs/**/__tests__/**/*.test.ts",
      "utils/**/__tests__/**/*.test.ts",
      "tests/**/*.test.ts",
    ],
  },
});
