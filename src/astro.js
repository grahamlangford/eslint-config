import astro from "eslint-plugin-astro";
import tseslint from "typescript-eslint";

import { typescriptRules } from "./typescript.js";

/** Astro components, their accessibility checks and the set:html ban. Use after typescript. */
const astroPreset = [
  ...astro.configs["flat/recommended"],
  ...astro.configs["flat/jsx-a11y-strict"],
  {
    name: "@grahamlangford/astro/parser-options",
    languageOptions: { parserOptions: { extraFileExtensions: [".astro"] } },
  },
  {
    name: "@grahamlangford/astro/rules",
    rules: { "astro/no-set-html-directive": "error" },
  },
  {
    // Astro reads a component's props from a type named Props, used or not.
    // astro-eslint-parser takes `project`, not `projectService`. It looks up the
    // TypeScript parser by name from the consumer's project, where pnpm does not
    // expose it, and on finding none picks the JS processor for <script> blocks.
    name: "@grahamlangford/astro/components",
    files: ["**/*.astro"],
    processor: "astro/client-side-ts",
    languageOptions: { parserOptions: { parser: tseslint.parser, projectService: false, project: true } },
    rules: {
      ...typescriptRules,
      "@typescript-eslint/no-unused-vars": ["error", { varsIgnorePattern: "^Props$" }],
    },
  },
  {
    // <script> blocks lint as virtual files outside the TS project, so they get no types.
    ...tseslint.configs.disableTypeChecked,
    name: "@grahamlangford/astro/script-blocks",
    files: ["**/*.astro/*.{js,ts}"],
  },
];

export default astroPreset;
