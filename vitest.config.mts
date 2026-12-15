import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  // Game components are .tsx; compile JSX with the automatic runtime (tsconfig keeps "preserve" for Next).
  oxc: { jsx: { runtime: "automatic" } },
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
});
