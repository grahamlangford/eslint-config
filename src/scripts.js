import noUnsanitized from "eslint-plugin-no-unsanitized";
import security from "eslint-plugin-security";
import tseslint from "typescript-eslint";

/** Default globs for scripts and tool config files. Re-scope with `{ files, extends: [scripts] }`. */
export const scriptFiles = ["scripts/**", "**/*.config.*"];

/**
 * Rules loosened for code that only runs on a developer's machine or in CI.
 * Shared with the tests preset.
 */
export const devRelaxations = {
  name: "@grahamlangford/scripts/relaxations",
  plugins: {
    "@typescript-eslint": tseslint.plugin,
    "no-unsanitized": noUnsanitized,
    security,
  },
  rules: {
    "no-console": "off",

    "@typescript-eslint/no-explicit-any": "off",
    "@typescript-eslint/no-non-null-assertion": "off",
    "@typescript-eslint/no-unsafe-argument": "off",
    "@typescript-eslint/no-unsafe-assignment": "off",
    "@typescript-eslint/no-unsafe-call": "off",
    "@typescript-eslint/no-unsafe-member-access": "off",
    "@typescript-eslint/no-unsafe-return": "off",

    // This code doesn't run in production.
    "security/detect-child-process": "off",
    "security/detect-non-literal-regexp": "off",
    "security/detect-non-literal-require": "off",
    "no-unsanitized/method": "off",
    "no-unsanitized/property": "off",
  },
};

const scripts = [
  {
    ...devRelaxations,
    files: scriptFiles,
    rules: {
      ...devRelaxations.rules,
      // Tool config files export an anonymous object by convention.
      "import-x/no-anonymous-default-export": "off",
    },
  },
];

export default scripts;
