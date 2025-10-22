// import js from "@eslint/js";
// import globals from "globals";
// import tseslint from "typescript-eslint";
// import pluginReact from "eslint-plugin-react";
// import { defineConfig } from "eslint/config";
//
//
// export default defineConfig([
//   { files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"], plugins: { js }, extends: ["js/recommended"] },
//   { files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"], languageOptions: { globals: {...globals.browser, ...globals.node} } },
//   tseslint.configs.recommended,
//   pluginReact.configs.flat.recommended,
// ]);
//
import js from "@eslint/js";
import globals from "globals";
import tseslint from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import pluginReact from "eslint-plugin-react";
import { defineConfig } from "eslint/config";

export default defineConfig([
  // Base configuration for JavaScript and TypeScript
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"], // Apply to all JS/TS files
    languageOptions: {
      ecmaVersion: 2022, // Use ECMAScript 2022 syntax
      sourceType: "module", // Use ES modules
      globals: {
        ...globals.browser, // Add browser globals (e.g., `window`, `document`)
        ...globals.node, // Add Node.js globals (e.g., `process`, `__dirname`)
      },
      parser: tsParser, // Use TypeScript parser
    },
    plugins: {
      "@typescript-eslint": tseslint, // TypeScript plugin
      react: pluginReact, // React plugin
    },
    rules: {
      // General rules
      "no-unused-vars": [
        "error", // Warn about unused variables
        {
          vars: "all",
          args: "all",
          argsIgnorePattern: "^_", // Ignore variables prefixed with `_`
          varsIgnorePattern: "^_", // Ignore variables prefixed with `_`
          caughtErrorsIgnorePattern: "^_", // Ignore errors prefixed with `_`
          caughtErrors: "all",
        },
      ],
      "no-unused-expressions": "warn", // Warn about unused expressions
      "react/react-in-jsx-scope": "off", // Not needed with React 17+
      "react/prop-types": "off", // Disable prop-types (using TypeScript)
    },
  },

  // Ignore specific directories
  {
    ignores: [
      "node_modules/", // Ignore node_modules
      "dist/", // Ignore build output
      "coverage/", // Ignore coverage reports
    ],
  },
]);
