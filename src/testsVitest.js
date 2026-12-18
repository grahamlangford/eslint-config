import vitest from "@vitest/eslint-plugin";

import { testFiles } from "./tests.js";

/** Vitest's recommended set plus stricter rules. Re-scope with `{ files, extends: [testsVitest] }`. */
const testsVitest = [
  {
    ...vitest.configs.recommended,
    name: "@grahamlangford/tests-vitest/recommended",
    files: testFiles,
  },
  {
    name: "@grahamlangford/tests-vitest/rules",
    files: testFiles,
    languageOptions: { globals: { ...vitest.configs.env.languageOptions.globals } },
    rules: {
      "vitest/expect-expect": "error",
      // A bare toThrow() passes on any error, so require a message or class.
      "vitest/require-to-throw-message": "error",
      "vitest/consistent-test-it": ["error", { fn: "it" }],
      "vitest/require-top-level-describe": "error",
      "vitest/no-done-callback": "error",
      "vitest/no-test-prefixes": "error",
      "vitest/prefer-to-be": "error",
      "vitest/prefer-to-contain": "error",
      "vitest/prefer-to-have-length": "error",
      // A skipped or commented-out test turns a red run green.
      "vitest/no-commented-out-tests": "error",
      "vitest/no-disabled-tests": "error",
    },
  },
];

export default testsVitest;
