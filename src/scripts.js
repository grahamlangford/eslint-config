import { devRelaxations } from "./devRelaxations.js";

/** Default globs for scripts and tool config files. Re-scope with `{ files, extends: [scripts] }`. */
export const scriptFiles = ["scripts/**", "**/*.config.*"];

const scripts = [
  {
    ...devRelaxations,
    name: "@grahamlangford/scripts/relaxations",
    files: scriptFiles,
    rules: {
      ...devRelaxations.rules,
      // Tool config files export an anonymous object by convention.
      "import-x/no-anonymous-default-export": "off",
    },
  },
];

export default scripts;
