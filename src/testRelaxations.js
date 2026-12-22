import noUnsanitized from "eslint-plugin-no-unsanitized";
import tseslint from "typescript-eslint";

import { devRelaxations } from "./devRelaxations.js";

/** devRelaxations, plus the type-safety and raw-HTML rules that mocks and fixtures break. */
export const testRelaxations = {
  plugins: {
    ...devRelaxations.plugins,
    "@typescript-eslint": tseslint.plugin,
    "no-unsanitized": noUnsanitized,
  },
  rules: {
    ...devRelaxations.rules,

    "@typescript-eslint/no-explicit-any": "off",
    "@typescript-eslint/no-non-null-assertion": "off",
    "@typescript-eslint/no-unsafe-argument": "off",
    "@typescript-eslint/no-unsafe-assignment": "off",
    "@typescript-eslint/no-unsafe-call": "off",
    "@typescript-eslint/no-unsafe-member-access": "off",
    "@typescript-eslint/no-unsafe-return": "off",

    "no-unsanitized/method": "off",
    "no-unsanitized/property": "off",
  },
};
