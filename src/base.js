import js from "@eslint/js";
import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import importX, { createNodeResolver } from "eslint-plugin-import-x";
import noUseExtendNative from "eslint-plugin-no-use-extend-native";
import promise from "eslint-plugin-promise";
import regexp from "eslint-plugin-regexp";
import sonarjs from "eslint-plugin-sonarjs";
import unicorn from "eslint-plugin-unicorn";

/** Correctness rules for any JavaScript or TypeScript project. Every other preset assumes it. */
const base = [
  {
    name: "@grahamlangford/base/linter-options",
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
  },
  { ...js.configs.recommended, name: "@grahamlangford/base/eslint-recommended" },
  comments.recommended,
  regexp.configs["flat/recommended"],
  {
    name: "@grahamlangford/base/rules",
    plugins: {
      "import-x": importX,
      "no-use-extend-native": noUseExtendNative,
      promise,
      sonarjs,
      unicorn,
    },
    // import-x's defaults leave out .jsx, both for files to follow and for extensionless imports.
    settings: {
      "import-x/extensions": [".js", ".jsx", ".mjs", ".cjs"],
      "import-x/resolver-next": [
        createNodeResolver({ extensions: [".js", ".jsx", ".mjs", ".cjs", ".json", ".node"] }),
      ],
    },
    rules: {
      eqeqeq: ["error", "always"],
      "preserve-caught-error": "error",
      "no-duplicate-imports": ["error", { allowSeparateTypeImports: true }],
      "no-console": "error",

      "@eslint-community/eslint-comments/require-description": [
        "error",
        { ignore: ["eslint-enable"] },
      ],

      "no-use-extend-native/no-use-extend-native": "error",

      "promise/param-names": "error",
      "promise/no-return-wrap": ["error", { allowReject: true }],
      "promise/no-new-statics": "error",
      "promise/no-return-in-finally": "error",
      "promise/valid-params": "error",

      "import-x/no-cycle": ["error", { ignoreExternal: true }],
      "import-x/no-extraneous-dependencies": "error",
      "import-x/first": "error",
      "import-x/no-self-import": "error",
      "import-x/no-useless-path-segments": "error",
      "import-x/no-absolute-path": "error",
      "import-x/no-amd": "error",

      // Dead logic that dead-code tools miss because the code is still referenced.
      "sonarjs/no-all-duplicated-branches": "error",
      "sonarjs/no-dead-store": "error",
      "sonarjs/no-gratuitous-expressions": "error",

      // Unicorn's bug-catchers only. Its style rules are deliberately left out.
      "unicorn/error-message": "error",
      "unicorn/no-thenable": "error",
      "unicorn/no-invalid-remove-event-listener": "error",
      "unicorn/no-instanceof-builtins": "error",
      "unicorn/no-invalid-fetch-options": "error",
      "unicorn/no-await-in-promise-methods": "error",
      "unicorn/no-accessor-recursion": "error",
      "unicorn/no-negation-in-equality-check": "error",
      "unicorn/no-new-array": "error",
    },
  },
];

export default base;
