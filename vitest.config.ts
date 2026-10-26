import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "packages/core/src/**/*.test.ts",
      "packages/create-openblog/src/**/*.test.ts",
      "packages/content/**/*.test.ts",
      "packages/components/src/**/*.test.ts",
      "templates/next/src/lib/cover-assets.test.ts",
      "templates/next/src/middleware.test.ts",
      "templates/next/src/chrome/**/*.test.ts",
    ],
  },
});
