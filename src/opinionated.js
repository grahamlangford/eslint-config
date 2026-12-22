import importX from "eslint-plugin-import-x";
import jsdoc from "eslint-plugin-jsdoc";
import promise from "eslint-plugin-promise";
import unicorn from "eslint-plugin-unicorn";

import { configFiles, jsFiles, tsFiles } from "./globs.js";

const nameReplacements = {
  replacements: {
    acc: false, arg: false, args: false, attrs: false, db: false, dev: false, dist: false, doc: false,
    docs: false, el: false, env: false, envs: false, err: false,
    ext: false, exts: false, fn: false, i: false, j: false, mod: false,
    num: false, obj: false, param: false, params: false, prev: false,
    prod: false, prop: false, props: false, ref: false, refs: false,
    src: false, str: false, util: false, utils: false, var: false, vars: false,
  },
  allowList: { e2e: true },
};

const filenameCases = { camelCase: true, pascalCase: true };

/**
 * Matters of taste that need no framework plugin. Put it after the framework
 * presets and before tests, playwright and scripts, which relax some of its rules.
 */
const opinionated = [
  {
    ...jsdoc.configs["flat/recommended-typescript-error"],
    name: "@grahamlangford/opinionated/jsdoc-ts",
    files: [...tsFiles, "**/*.astro"],
    rules: {
      ...jsdoc.configs["flat/recommended-typescript-error"].rules,
      // A Generator return type covers @yields.
      "jsdoc/require-yields": "off",
    },
  },
  {
    // JS files carry their types in JSDoc, so @type and @typedef are allowed there.
    ...jsdoc.configs["flat/recommended-typescript-flavor-error"],
    name: "@grahamlangford/opinionated/jsdoc-js",
    files: jsFiles,
    // Accepts @extends, which TypeScript reads, as well as @augments.
    settings: { jsdoc: { tagNamePreference: { extends: "extends" } } },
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
      // DOM, rehype and Shiki APIs work by changing the object they pass in.
      "no-param-reassign": ["error", { props: false }],

      "promise/prefer-await-to-then": "error",

      "import-x/no-anonymous-default-export": "error",

      "unicorn/filename-case": [
        "error",
        { cases: filenameCases, checkDirectories: false },
      ],
      "unicorn/name-replacements": ["error", nameReplacements],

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
  {
    name: "@grahamlangford/opinionated/script-names",
    files: ["scripts/**"],
    rules: {
      "unicorn/filename-case": [
        "error",
        { cases: { ...filenameCases, kebabCase: true }, checkDirectories: false },
      ],
    },
  },
  {
    // Tools and the packages being declared choose these names.
    name: "@grahamlangford/opinionated/fixed-names",
    files: [...configFiles, "**/*.d.{ts,mts,cts}"],
    rules: {
      "unicorn/filename-case": "off",
      "unicorn/name-replacements": ["error", { ...nameReplacements, checkFilenames: false }],
    },
  },
];

export default opinionated;
