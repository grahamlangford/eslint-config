import tseslint from "typescript-eslint";

import { jsFiles } from "./globs.js";
import { typescriptRules } from "./typescriptRules.js";

/**
 * Type-aware rules for JavaScript that TypeScript checks through JSDoc. Use after
 * opinionated, whose JSDoc rules suit untyped JS, and before the test presets.
 * The tsconfig must include every linted JS file.
 */
const typescriptJs = [
  {
    name: "@grahamlangford/typescript-js/rules",
    files: jsFiles,
    // Astro <script> blocks are virtual files, which have no types.
    ignores: ["**/*.astro/**"],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      // Skips the config scoped to TS files, which turns off core rules such as no-undef.
      ...Object.assign(
        {},
        ...tseslint.configs.strictTypeChecked
          .filter((config) => !config.files)
          .map((config) => config.rules),
      ),
      ...typescriptRules,
      // typescript-eslint turns this off, but its own version misses self.setTimeout.
      "no-implied-eval": "error",

      // A tag often exists only to give the type, and a Generator type covers @yields.
      "jsdoc/require-param-description": "off",
      "jsdoc/require-property-description": "off",
      "jsdoc/require-returns-description": "off",
      "jsdoc/require-yields": "off",
    },
  },
];

export default typescriptJs;
