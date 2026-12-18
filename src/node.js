import n from "eslint-plugin-n";
import globals from "globals";

/** Rules for code that runs on Node. Unscoped: wrap it in `{ files, extends: [node] }`. */
const nodePreset = [
  {
    name: "@grahamlangford/node/rules",
    plugins: { n },
    languageOptions: { globals: { ...globals.node } },
    rules: {
      "n/no-deprecated-api": "error",
      "n/no-path-concat": "error",
      "n/no-new-require": "error",
      "n/process-exit-as-throw": "error",
      "n/prefer-promises/fs": "error",
      "n/prefer-promises/dns": "error",
    },
  },
];

export default nodePreset;
