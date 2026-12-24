import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Local reference material, not code.
  globalIgnores(["inspire/**", "some-personal-quote-collection/**"]),
]);

export default eslintConfig;
