import playwright from "eslint-plugin-playwright";

/** Default globs for Playwright specs. Wrapping with `extends` only narrows them; map `files` to replace them. */
export const playwrightFiles = ["**/*.spec.{ts,js}", "e2e/**"];

/** Playwright's recommended set, stricter matchers and a ban on unconditional skips. */
const playwrightPreset = [
  {
    ...playwright.configs["flat/recommended"],
    name: "@grahamlangford/playwright/recommended",
    files: playwrightFiles,
  },
  {
    name: "@grahamlangford/playwright/rules",
    files: playwrightFiles,
    rules: {
      // A skip that always applies turns a red run green; a condition must decide it.
      "playwright/no-skipped-test": ["error", { allowConditional: true }],
      "playwright/no-commented-out-tests": "error",
      "playwright/require-to-throw-message": "error",
      "playwright/no-get-by-title": "error",
      "playwright/prefer-comparison-matcher": "error",
      "playwright/prefer-equality-matcher": "error",
      "playwright/prefer-strict-equal": "error",
      "playwright/prefer-to-be": "error",
      "playwright/prefer-to-contain": "error",
      "playwright/prefer-to-have-count": "error",
      "playwright/prefer-to-have-length": "error",
      // Taste: share setup through fixtures instead of beforeEach.
      "playwright/no-hooks": "error",

      // Specs step through a page in order.
      "no-await-in-loop": "off",
      // describe › test › step › toPass nests four deep.
      "max-nested-callbacks": "off",
      "max-lines": "off",
    },
  },
];

export default playwrightPreset;
