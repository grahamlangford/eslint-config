import { fixupConfigRules } from "@eslint/compat";
import shopify from "@shopify/eslint-plugin";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactPlugin from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import noEffect from "eslint-plugin-react-you-might-not-need-an-effect";
import globals from "globals";

import { jsFiles, tsFiles } from "./globs.js";

const files = [...jsFiles, ...tsFiles];
const scope = (config, name) => ({ ...config, name, files });
// eslint-plugin-react 7.37.5 still calls context methods ESLint 10 removed.
const fixReact = (config) => fixupConfigRules(config)[0];

/** React, hooks, effects and accessibility, browser globals, React's raw-HTML ban and React taste rules. */
const reactPreset = [
  scope(fixReact(reactPlugin.configs.flat.recommended), "@grahamlangford/react/react-recommended"),
  scope(fixReact(reactPlugin.configs.flat["jsx-runtime"]), "@grahamlangford/react/jsx-runtime"),
  scope(reactHooks.configs.flat.recommended, "@grahamlangford/react/hooks-recommended"),
  scope(jsxA11y.flatConfigs.strict, "@grahamlangford/react/jsx-a11y-strict"),
  scope(noEffect.configs.strict, "@grahamlangford/react/no-effect-strict"),
  {
    name: "@grahamlangford/react/rules",
    files,
    plugins: { "@shopify": shopify },
    languageOptions: { globals: globals.browser },
    settings: { react: { version: "detect" } },
    rules: {
      "react/prop-types": "off",
      "react/no-array-index-key": "error",
      "react/no-unused-prop-types": "error",
      "react/no-unstable-nested-components": ["error", { allowAsProps: true }],
      "react/jsx-no-useless-fragment": ["error", { allowExpressions: true }],
      "react-hooks/exhaustive-deps": "error",

      // React's raw-HTML way in. Matches the name wherever it appears.
      // A project's own no-restricted-syntax replaces this one, so restate it there.
      "no-restricted-syntax": [
        "error",
        {
          selector:
            ":matches(Identifier, JSXIdentifier)[name='dangerouslySetInnerHTML'], Literal[value='dangerouslySetInnerHTML']",
          message: "Raw HTML bypasses React's escaping. Render elements instead.",
        },
      ],

      // Taste rules that need a React plugin.
      "react/forbid-elements": [
        "error",
        {
          forbid: [
            { element: "b", message: "use <strong> instead" },
            { element: "i", message: "use <em> instead" },
          ],
        },
      ],
      "react/jsx-max-depth": ["error", { max: 5 }],
      "@shopify/react-hooks-strict-return": "error",
    },
  },
];

export default reactPreset;
