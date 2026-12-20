import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import hooks from "eslint-plugin-react-hooks";
import globals from "globals";
import ts from "typescript-eslint";

export default defineConfig(
  { ignores: ["dist/**", ".*/**", "playwright-report/**", "test-results/**"] },
  js.configs.recommended,
  {
    files: ["src/**/*.{js,jsx,mjs,cjs}"],
    ignores: ["**/*.test.mjs"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program",
          message: "Use TypeScript for application code.",
        },
      ],
    },
  },
  {
    files: ["src/**/*.{js,jsx,ts,tsx,mjs,mts}", "e2e/**/*.mjs"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["**/*.{jsx,ts,tsx,mts}"],
    extends: [ts.configs.recommended],
  },
  {
    files: ["src/**/*.{jsx,tsx,ts}"],
    plugins: { "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
  {
    files: ["*.mjs", "scripts/**/*.cjs", "e2e/**/*.mjs", "**/*.test.mjs"],
    languageOptions: { globals: globals.node },
  },
);
