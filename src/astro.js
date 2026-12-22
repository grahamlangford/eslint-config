import astro from "eslint-plugin-astro";
import tseslint from "typescript-eslint";

import { typescriptRules } from "./typescriptRules.js";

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
    // astro-eslint-parser takes `project`, not `projectService`.
    name: "@grahamlangford/astro/components",
    files: ["**/*.astro"],
    // The Astro plugin and parser both resolve the TS parser by name from cwd, which pnpm
    // doesn't expose, so the processor and parser are set here.
    processor: "astro/client-side-ts",
    languageOptions: { parserOptions: { parser: tseslint.parser, projectService: false, project: true } },
    rules: {
      ...typescriptRules,
      // import-x parses imports with the Astro parser, which prints an error for each TS or JSX file.
      "import-x/no-cycle": "off",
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
