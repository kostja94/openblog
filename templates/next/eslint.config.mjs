import { defineConfig, globalIgnores } from "eslint/config";
import { fileURLToPath } from "node:url";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { settings: { next: { rootDir: fileURLToPath(new URL(".", import.meta.url)) } } },
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
  { files: ["**/*.test.ts"], rules: { "react/no-children-prop": "off" } },
  { files: ["**/bin/*.js"], rules: { "@typescript-eslint/no-require-imports": "off" } },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "**/scaffold/**"]),
]);

export default eslintConfig;
