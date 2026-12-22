import tseslint from "typescript-eslint";

import { jsFiles } from "./globs.js";
import { typescriptRules } from "./typescriptRules.js";

/**
 * Type-aware rules for JavaScript that TypeScript checks through JSDoc. Use after
 * typescript, which turns them off for JS. The tsconfig must include every linted JS file.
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
    },
  },
];

export default typescriptJs;
