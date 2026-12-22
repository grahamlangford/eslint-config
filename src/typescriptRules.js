/** Tuned typescript-eslint options, shared with the astro preset for component frontmatter. */
export const typescriptRules = {
  "@typescript-eslint/restrict-template-expressions": [
    "error",
    {
      allowAny: false,
      allowBoolean: false,
      allowNever: false,
      allowNullish: false,
      allowNumber: true,
      allowRegExp: false,
    },
  ],
  "@typescript-eslint/switch-exhaustiveness-check": [
    "error",
    {
      considerDefaultExhaustiveForUnions: true,
      allowDefaultCaseForExhaustiveSwitch: true,
      requireDefaultForNonUnion: true,
    },
  ],
  "@typescript-eslint/no-explicit-any": [
    "error",
    { fixToUnknown: true, ignoreRestArgs: true },
  ],
  // node:test tracks top-level test()/describe() calls, so their promises need no await.
  "@typescript-eslint/no-floating-promises": [
    "error",
    {
      allowForKnownSafeCalls: [
        { from: "package", package: "node:test", name: ["test", "describe", "it"] },
      ],
    },
  ],
  // variables: false still reports a use before the declaration in the same scope.
  // Taste, but it needs the typescript-eslint plugin, so it lives here.
  "@typescript-eslint/no-use-before-define": [
    "error",
    { functions: false, variables: false, ignoreTypeReferences: false },
  ],
  // Fix the code instead of disabling these.
  "@eslint-community/eslint-comments/no-restricted-disable": [
    "error",
    "@typescript-eslint/no-explicit-any",
    "@typescript-eslint/no-floating-promises",
    "@typescript-eslint/no-misused-promises",
    "@typescript-eslint/no-unsafe-*",
    "@typescript-eslint/switch-exhaustiveness-check",
    "@eslint-community/eslint-comments/no-restricted-disable",
  ],
};
