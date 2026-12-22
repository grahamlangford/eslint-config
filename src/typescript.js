import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import tseslint from "typescript-eslint";

import { jsFiles, tsFiles } from "./globs.js";
import { typescriptRules } from "./typescriptRules.js";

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
      // Widens base's list, so no-cycle follows TS files too.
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
