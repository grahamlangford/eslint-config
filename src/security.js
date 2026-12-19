import noUnsanitized from "eslint-plugin-no-unsanitized";
import security from "eslint-plugin-security";

/** Framework-neutral security rules. Framework raw-HTML bans live in react and astro. */
const securityPreset = [
  { ...noUnsanitized.configs.recommended, name: "@grahamlangford/security/no-unsanitized" },
  { ...security.configs.recommended, name: "@grahamlangford/security/security-recommended" },
  {
    name: "@grahamlangford/security/rules",
    rules: {
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",

      // Mostly false alarms.
      "security/detect-object-injection": "off",
      "security/detect-non-literal-fs-filename": "off",
      // regexp/no-super-linear-backtracking in base covers this, with fewer false alarms.
      "security/detect-unsafe-regex": "off",
    },
  },
];

export default securityPreset;
