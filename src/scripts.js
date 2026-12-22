import { devRelaxations } from "./devRelaxations.js";
import { configFiles } from "./globs.js";

/** Default globs for scripts and tool config files. Re-scope as for `testFiles`. */
export const scriptFiles = ["scripts/**", ...configFiles];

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
