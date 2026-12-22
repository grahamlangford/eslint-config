import security from "eslint-plugin-security";
import tseslint from "typescript-eslint";

/**
 * Rules loosened for code that only runs on a developer's machine or in CI.
 */
export const devRelaxations = {
  plugins: {
    "@typescript-eslint": tseslint.plugin,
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

    "security/detect-child-process": "off",
    "security/detect-non-literal-regexp": "off",
    "security/detect-non-literal-require": "off",
  },
};
