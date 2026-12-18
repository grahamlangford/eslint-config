import importX from "eslint-plugin-import-x";
import jsdoc from "eslint-plugin-jsdoc";
import promise from "eslint-plugin-promise";
import unicorn from "eslint-plugin-unicorn";

import { jsFiles, tsFiles } from "./globs.js";

/**
 * Matters of taste that need no framework plugin. Put it after the framework
 * presets and before tests, playwright and scripts, which relax some of its rules.
 */
const opinionated = [
  {
    ...jsdoc.configs["flat/recommended-typescript-error"],
    name: "@grahamlangford/opinionated/jsdoc-ts",
    files: [...tsFiles, "**/*.astro"],
  },
  {
    // JS files carry their types in JSDoc, so @type and @typedef are allowed there.
    ...jsdoc.configs["flat/recommended-typescript-flavor-error"],
    name: "@grahamlangford/opinionated/jsdoc-js",
    files: jsFiles,
  },
  {
    name: "@grahamlangford/opinionated/rules",
    plugins: { "import-x": importX, jsdoc, promise, unicorn },
    rules: {
      complexity: ["error", 15],
      "max-depth": ["error", 4],
      "max-params": ["error", 4],
      "max-nested-callbacks": ["error", 3],
      "max-lines": ["error", { max: 800, skipComments: true }],
      curly: ["error", "all"],
      "no-param-reassign": [
        "error",
        { props: true, ignorePropertyModificationsFor: ["draft", "state"] },
      ],

      "promise/prefer-await-to-then": "error",

      "import-x/no-anonymous-default-export": "error",
      "import-x/no-unassigned-import": [
        "error",
        { allow: ["**/*.css", "**/*.scss", "**/*.sass", "**/*.less"] },
      ],

      "unicorn/filename-case": ["error", { cases: { camelCase: true, pascalCase: true } }],
      "unicorn/name-replacements": [
        "error",
        {
          replacements: {
            acc: false, arg: false, args: false, db: false, dev: false, doc: false,
            docs: false, env: false, envs: false, err: false, ev: false, evt: false,
            ext: false, exts: false, fn: false, i: false, j: false, mod: false,
            num: false, obj: false, param: false, params: false, prev: false,
            prod: false, prop: false, props: false, ref: false, refs: false,
            str: false, util: false, utils: false, var: false, vars: false,
          },
          allowList: { e2e: true },
        },
      ],

      // Function and parameter names should explain themselves; JSDoc is optional.
      "jsdoc/require-jsdoc": "off",
      "jsdoc/require-param": "off",
      "jsdoc/require-returns": "off",
      "jsdoc/tag-lines": "off",
      "jsdoc/require-hyphen-before-param-description": ["error", "never"],
      "jsdoc/require-asterisk-prefix": "error",
      "jsdoc/no-blank-blocks": "error",
      "jsdoc/no-blank-block-descriptions": "error",
    },
  },
];

export default opinionated;
