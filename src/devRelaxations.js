import security from "eslint-plugin-security";

/**
 * Rules loosened for code that only runs on a developer's machine or in CI.
 */
export const devRelaxations = {
  plugins: { security },
  rules: {
    "no-console": "off",

    "security/detect-child-process": "off",
    "security/detect-non-literal-regexp": "off",
    "security/detect-non-literal-require": "off",
  },
};
