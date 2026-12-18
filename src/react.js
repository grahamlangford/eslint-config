import { fixupPluginRules } from "@eslint/compat";
import shopify from "@shopify/eslint-plugin";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactPlugin from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import noEffect from "eslint-plugin-react-you-might-not-need-an-effect";

// eslint-plugin-react 7.37.5 still calls context methods ESLint 10 removed.
const react = fixupPluginRules(reactPlugin);
const withReact = (config) => ({ ...config, plugins: { ...config.plugins, react } });

const files = ["**/*.{js,jsx,mjs,ts,tsx,mts}"];
const scope = (config, name) => ({ ...config, name, files });

/** React, hooks, effects and accessibility, plus React's raw-HTML ban and React taste rules. */
const reactPreset = [
  scope(withReact(reactPlugin.configs.flat.recommended), "@grahamlangford/react/react-recommended"),
  scope(withReact(reactPlugin.configs.flat["jsx-runtime"]), "@grahamlangford/react/jsx-runtime"),
  scope(reactHooks.configs.flat.recommended, "@grahamlangford/react/hooks-recommended"),
  scope(jsxA11y.flatConfigs.strict, "@grahamlangford/react/jsx-a11y-strict"),
  {
    name: "@grahamlangford/react/rules",
    files,
    plugins: {
      "@shopify": shopify,
      "react-you-might-not-need-an-effect": noEffect,
    },
    settings: { react: { version: "detect" } },
    rules: {
      "react/prop-types": "off",
      "react/no-array-index-key": "error",
      "react/no-unused-prop-types": "error",
      "react/no-unstable-nested-components": ["error", { allowAsProps: true }],
      "react/jsx-no-useless-fragment": ["error", { allowExpressions: true }],
      "react-hooks/exhaustive-deps": "error",

      ...Object.fromEntries(
        Object.keys(noEffect.rules).map((rule) => [
          `react-you-might-not-need-an-effect/${rule}`,
          "error",
        ]),
      ),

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
