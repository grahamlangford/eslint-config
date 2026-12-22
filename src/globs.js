export const jsFiles = ["**/*.{js,jsx,mjs,cjs}"];
export const tsFiles = ["**/*.{ts,tsx,mts,cts}"];
/** Tool config files. Limited to JS and TS, because a glob that names JSON makes ESLint lint it. */
export const configFiles = [
  "**/*.config.{js,jsx,mjs,cjs,ts,tsx,mts,cts}",
  "**/.*.{js,mjs,cjs,ts,mts,cts}",
];
