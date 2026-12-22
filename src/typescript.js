import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import tseslint from "typescript-eslint";

import { jsFiles, tsFiles } from "./globs.js";

/** Tuned typescript-eslint options, shared with the astro preset for component frontmatter. */
export const typescriptRules = {
  "@typescript-eslint/restrict-template-expressions": [
    "error",
    {
      allowAny: false,
      allowBoolean: false,
      allowNever: false,
      allowNullish: false,
      allowNumber: true,
      allowRegExp: false,
    },
  ],
  "@typescript-eslint/switch-exhaustiveness-check": [
    "error",
    {
      considerDefaultExhaustiveForUnions: true,
      allowDefaultCaseForExhaustiveSwitch: true,
      requireDefaultForNonUnion: true,
    },
  ],
  "@typescript-eslint/no-explicit-any": [
    "error",
    { fixToUnknown: true, ignoreRestArgs: true },
  ],
  // node:test tracks top-level test()/describe() calls, so their promises need no await.
  "@typescript-eslint/no-floating-promises": [
    "error",
    {
      allowForKnownSafeCalls: [
        { from: "package", package: "node:test", name: ["test", "describe", "it"] },
      ],
    },
  ],
  // Taste, but it needs the typescript-eslint plugin, so it lives here.
  "@typescript-eslint/no-use-before-define": [
    "error",
    { functions: false, ignoreTypeReferences: false },
  ],
  // Fix the code instead of disabling these.
  "@eslint-community/eslint-comments/no-restricted-disable": [
    "error",
    "@typescript-eslint/no-explicit-any",
    "@typescript-eslint/no-floating-promises",
    "@typescript-eslint/no-misused-promises",
    "@typescript-eslint/no-unsafe-*",
    "@typescript-eslint/switch-exhaustiveness-check",
    "@eslint-community/eslint-comments/no-restricted-disable",
  ],
};

/**
 * typescript-eslint's strictTypeChecked with tuned options. The project adds
 * `tsconfigRootDir` itself, in a parserOptions block after this preset.
 */
const typescriptPreset = [
  ...tseslint.configs.strictTypeChecked,
  {
    name: "@grahamlangford/typescript/parser-options",
    languageOptions: { parserOptions: { projectService: true } },
  },
  {
    name: "@grahamlangford/typescript/import-resolver",
    settings: {
      "import-x/resolver-next": [createTypeScriptImportResolver()],
      // import-x skips imported files with other extensions, so no-cycle would miss TS cycles.
      "import-x/extensions": [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts"],
    },
  },
  {
    name: "@grahamlangford/typescript/rules",
    files: tsFiles,
    rules: typescriptRules,
  },
  {
    // Each `declare module` block needs its own imports.
    name: "@grahamlangford/typescript/declarations",
    files: ["**/*.d.{ts,mts,cts}"],
    rules: { "no-duplicate-imports": "off" },
  },
  {
    // Plain JS files usually sit outside the tsconfig, so they get no type-aware rules.
    ...tseslint.configs.disableTypeChecked,
    name: "@grahamlangford/typescript/js-untyped",
    files: jsFiles,
  },
];

export default typescriptPreset;
