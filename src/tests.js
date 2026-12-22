import { devRelaxations } from "./devRelaxations.js";

/** Default globs for test files. Wrapping with `extends` only narrows them; map `files` to replace them. */
export const testFiles = [
  "**/*.{test,spec}.{js,jsx,mjs,cjs,ts,tsx,mts,cts}",
  "**/__tests__/**",
  "**/__mocks__/**",
];

/** Runner-neutral loosening for test files. Pair it with a runner preset such as tests-vitest. */
const tests = [
  {
    ...devRelaxations,
    name: "@grahamlangford/tests/relaxations",
    files: testFiles,
    rules: {
      ...devRelaxations.rules,
      "no-unsanitized/method": "off",
      "no-unsanitized/property": "off",
      // Tests import deprecated APIs to test them, and their types are looser.
      "@typescript-eslint/no-deprecated": "off",
      "@typescript-eslint/no-unnecessary-condition": "off",
      // describe › it › callback nests deep, and test files run long.
      "max-nested-callbacks": "off",
      "max-lines": "off",
    },
  },
];

export default tests;
