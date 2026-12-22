import importX from "eslint-plugin-import-x";
import jsdoc from "eslint-plugin-jsdoc";
import promise from "eslint-plugin-promise";
import unicorn from "eslint-plugin-unicorn";

import { configFiles, jsFiles, tsFiles } from "./globs.js";

const nameReplacements = {
  replacements: {
    acc: false, arg: false, args: false, attrs: false, db: false, dev: false, dist: false, doc: false,
    docs: false, el: false, env: false, envs: false, err: false, ev: false, evt: false,
    ext: false, exts: false, fn: false, i: false, j: false, mod: false,
    num: false, obj: false, param: false, params: false, prev: false,
    prod: false, prop: false, props: false, ref: false, refs: false,
    src: false, str: false, util: false, utils: false, var: false, vars: false,
  },
  allowList: { e2e: true },
};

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
    // Accepts @extends, which TypeScript reads, as well as @augments.
    settings: { jsdoc: { tagNamePreference: { extends: "extends" } } },
    rules: {
      ...jsdoc.configs["flat/recommended-typescript-flavor-error"].rules,
      // In type-checked JS a tag often exists only to give the type.
      "jsdoc/require-param-description": "off",
      "jsdoc/require-property-description": "off",
      "jsdoc/require-returns-description": "off",
      // A @returns {Generator} type already says it.
      "jsdoc/require-yields": "off",
    },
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

      "unicorn/filename-case": ["error", { cases: { camelCase: true, pascalCase: true } }],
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
        { cases: { camelCase: true, pascalCase: true, kebabCase: true } },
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
