import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { ESLint } from "eslint";
import globals from "globals";

import base from "../src/base.js";
import astro from "../src/astro.js";
import node from "../src/node.js";
import opinionated from "../src/opinionated.js";
import playwright from "../src/playwright.js";
import react from "../src/react.js";
import scripts from "../src/scripts.js";
import security from "../src/security.js";
import tests from "../src/tests.js";
import testsVitest from "../src/testsVitest.js";
import typescript from "../src/typescript.js";
import typescriptJs from "../src/typescriptJs.js";

const cwd = fileURLToPath(new URL("fixture", import.meta.url));

// Relaxation presets come after opinionated, as the README requires.
const allPresets = [
  ...base,
  ...typescript,
  { languageOptions: { parserOptions: { tsconfigRootDir: cwd } } },
  ...react,
  ...astro,
  ...node,
  ...security,
  ...opinionated,
  ...scripts,
  ...tests,
  ...testsVitest,
  ...playwright,
];

const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: allPresets });

// Separate from allPresets, which covers JS files without type-aware rules.
const typedJs = new ESLint({
  cwd,
  overrideConfigFile: true,
  overrideConfig: [
    ...base,
    ...typescript,
    ...typescriptJs,
    { languageOptions: { parserOptions: { tsconfigRootDir: cwd } } },
  ],
});

// Every preset, with typescript-js where the README puts it.
const afterOpinionated = allPresets.indexOf(opinionated.at(-1)) + 1;
const allTyped = new ESLint({
  cwd,
  overrideConfigFile: true,
  overrideConfig: allPresets.toSpliced(afterOpinionated, 0, ...typescriptJs),
});

const results = new Map();
async function lint(file) {
  if (!results.has(file)) {
    results.set(file, (async () => (await eslint.lintFiles([file]))[0])());
  }
  return results.get(file);
}

async function ruleIds(file) {
  const result = await lint(file);
  const fatal = result.messages.filter((m) => m.fatal || !m.ruleId);
  assert.deepEqual(fatal, [], `parse or load failure in ${file}`);
  return new Set(result.messages.map((m) => m.ruleId));
}

function assertFires(ids, expected) {
  for (const rule of expected) {
    assert.ok(ids.has(rule), `expected ${rule}; got ${[...ids].join(", ")}`);
  }
}

describe("presets on ESLint 10", () => {
  it("base catches bugs but allows reduce", async () => {
    const ids = await ruleIds("src/base-bad.js");
    assertFires(ids, ["eqeqeq", "unicorn/error-message", "unicorn/no-thenable"]);
    assert.ok(!ids.has("unicorn/no-array-reduce"));
  });

  it("base forbids == null as well as == 1", async () => {
    const result = await lint("src/base-bad.js");
    const eqeqeq = result.messages.filter((m) => m.ruleId === "eqeqeq");
    assert.deepEqual(eqeqeq.map((m) => m.line), [4, 13]);
  });

  it("security flags HTML sinks and eval", async () => {
    assertFires(await ruleIds("src/security-bad.js"), ["no-unsanitized/property", "no-eval"]);
  });

  it("typescript runs type-aware rules", async () => {
    assertFires(await ruleIds("src/ts-bad.ts"), [
      "@typescript-eslint/no-explicit-any",
      "@typescript-eslint/no-floating-promises",
    ]);
  });

  it("typescript catches import cycles and keeps base's extensions", async () => {
    for (const file of ["src/cycleTsA.ts", "src/cycleTsxA.tsx", "src/cycleJsxA.jsx"]) {
      assertFires(await ruleIds(file), ["import-x/no-cycle"]);
    }
    const { settings } = await eslint.calculateConfigForFile("src/cycleTsA.ts");
    assert.deepEqual(
      settings["import-x/extensions"].toSorted(),
      [".cjs", ".cts", ".js", ".jsx", ".mjs", ".mts", ".ts", ".tsx"],
    );
  });

  it("typescript-js runs the tuned type-aware rules on JS files", async () => {
    const [{ messages }] = await typedJs.lintFiles(["src/typedBad.js"]);
    // The number in a template on line 4 is fine only under the tuned options.
    assert.deepEqual(messages.map((m) => [m.line, m.ruleId]), [
      [4, "@typescript-eslint/no-floating-promises"],
    ]);
    for (const extension of ["js", "jsx", "mjs", "cjs"]) {
      const { rules } = await typedJs.calculateConfigForFile(`src/typedBad.${extension}`);
      assert.equal(rules["@typescript-eslint/no-floating-promises"][0], 2, extension);
    }
  });

  it("only test files relax the type-safety rules", async () => {
    const level = async (file, rule) => (await allTyped.calculateConfigForFile(file)).rules[rule][0];
    for (const rule of [
      "no-explicit-any",
      "no-non-null-assertion",
      "no-unsafe-argument",
      "no-unsafe-assignment",
      "no-unsafe-call",
      "no-unsafe-member-access",
      "no-unsafe-return",
    ]) {
      const id = `@typescript-eslint/${rule}`;
      for (const file of ["scripts/build.js", "scripts/build.ts", "tool.config.js", "vite.config.ts", ".toolrc.mjs"]) {
        assert.equal(await level(file, id), 2, `${rule} in ${file}`);
      }
      for (const file of ["src/math.test.js", "src/math.test.ts", "scripts/build.test.ts", "src/login.e2e.ts"]) {
        assert.equal(await level(file, id), 0, `${rule} in ${file}`);
      }
    }
    assert.equal(await level("scripts/build.ts", "no-console"), 0);
  });

  it("JS needs JSDoc descriptions unless TypeScript checks it", async () => {
    assert.deepEqual([...(await ruleIds("src/jsdocTags.js"))].toSorted(), [
      "jsdoc/require-param-description",
      "jsdoc/require-property-description",
      "jsdoc/require-returns-description",
      "jsdoc/require-yields",
    ]);
    const [{ messages }] = await allTyped.lintFiles(["src/jsdocTags.js"]);
    assert.deepEqual(messages, []);
  });

  it("base accepts RegExp.escape", async () => {
    const [{ messages }] = await eslint.lintText('export const dot = RegExp.escape(".");\n', {
      filePath: "src/escape.js",
    });
    assert.deepEqual(messages, []);
  });

  it("opinionated bans short names for events", async () => {
    for (const name of ["e", "ev", "evt"]) {
      const [{ messages }] = await eslint.lintText(`export const f = (${name}) => ${name};\n`, {
        filePath: "src/handler.js",
      });
      assert.deepEqual(messages.map((m) => m.ruleId), ["unicorn/name-replacements"], name);
    }
  });

  it("opinionated bans reassigning a parameter, not changing its properties", async () => {
    const code = "export const f = (node) => {\n  node.a = 1;\n  node = null;\n  return node;\n};\n";
    const [{ messages }] = await eslint.lintText(code, { filePath: "src/reassign.js" });
    assert.deepEqual(messages.filter((m) => m.ruleId === "no-param-reassign").map((m) => m.line), [3]);
  });

  it("only test files may write raw HTML", async () => {
    for (const [file, expected] of [["scripts/build.js", 2], ["src/math.test.ts", 0], ["src/login.e2e.ts", 0]]) {
      const { rules } = await eslint.calculateConfigForFile(file);
      assert.equal(rules["no-unsanitized/method"][0], expected, file);
      assert.equal(rules["no-unsanitized/property"][0], expected, file);
    }
  });

  it("typescript-js is a public subpath", async () => {
    const { default: published } = await import("@grahamlangford/eslint-config/typescript-js");
    assert.equal(published, typescriptJs);
  });

  it("opinionated leaves side-effect and type-only imports alone", async () => {
    const code = 'import "./styles.js";\nimport type {} from "eslint";\n';
    const [{ messages }] = await eslint.lintText(code, { filePath: "src/sum.spec.ts" });
    assert.deepEqual(messages, []);
  });

  it("opinionated checks filenames, except where a tool or package sets them", async () => {
    const filenameRules = async (file) => {
      const [result] = await eslint.lintText("export {};\n", { filePath: file });
      return result.messages.map((m) => m.ruleId);
    };
    assert.deepEqual(await filenameRules("src/two-words.js"), ["unicorn/filename-case"]);
    assert.deepEqual(await filenameRules("src/tmp.js"), ["unicorn/name-replacements"]);
    for (const file of [
      "packages/two-words/index.js",
      "scripts/build-site.js",
      "scripts/two_words/build.js",
      "astro-paper.config.js",
      "vite.lib.config.js",
      ".html-validate.mjs",
    ]) {
      assert.deepEqual(await filenameRules(file), [], file);
    }
    for (const extension of ["ts", "mts", "cts"]) {
      const { rules } = await eslint.calculateConfigForFile(`types/tmp-dir.d.${extension}`);
      assert.equal(rules["unicorn/filename-case"][0], 0, extension);
      assert.equal(rules["unicorn/name-replacements"][1].checkFilenames, false, extension);
    }
  });

  it("typescript allows a closure to use a later variable, but not the same scope", async () => {
    const code = "export const early = () => later;\nexport const now = later;\nconst later = 1;\n";
    const [{ messages }] = await eslint.lintText(code, { filePath: "src/sum.spec.ts" });
    const lines = messages.filter((m) => m.ruleId === "@typescript-eslint/no-use-before-define").map((m) => m.line);
    assert.deepEqual(lines, [2]);
  });

  it("base catches import cycles without the typescript preset", async () => {
    const jsOnly = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: [...base, ...react] });
    for (const file of ["src/cycleJsA.js", "src/cycleJsxA.jsx", "src/cycleMjsA.mjs"]) {
      const [{ messages }] = await jsOnly.lintFiles([file]);
      assertFires(new Set(messages.map((m) => m.ruleId)), ["import-x/no-cycle"]);
    }
    const { settings } = await jsOnly.calculateConfigForFile("src/cycleMjsA.mjs");
    assert.deepEqual(settings["import-x/extensions"].toSorted(), [".cjs", ".js", ".jsx", ".mjs"]);
  });

  it("astro prints no parse errors for components that import TS or JSX", async (t) => {
    const warn = t.mock.method(console, "warn", () => {});
    await ruleIds("src/AstroImports.astro");
    assert.equal(warn.mock.callCount(), 0);
  });

  it("react knows browser globals", async () => {
    const [{ messages }] = await eslint.lintText(
      "export const title = document.title + window.location.href;\n",
      { filePath: "src/Browser.jsx" },
    );
    assert.deepEqual(messages, []);
    for (const file of ["src/Browser.jsx", "src/browser.js"]) {
      const { languageOptions } = await eslint.calculateConfigForFile(file);
      const missing = Object.keys(globals.browser).filter((name) => !(name in languageOptions.globals));
      assert.deepEqual(missing, [], file);
    }
  });

  it("scripts relaxes JS and TS config files and leaves others unlinted", async () => {
    for (const extension of ["js", "jsx", "mjs", "cjs", "ts", "tsx", "mts", "cts"]) {
      const { rules } = await eslint.calculateConfigForFile(`tool.config.${extension}`);
      assert.equal(rules["no-console"][0], 0, extension);
    }
    for (const extension of ["js", "mjs", "cjs", "ts", "mts", "cts"]) {
      const { rules } = await eslint.calculateConfigForFile(`.toolrc.${extension}`);
      assert.equal(rules["no-console"][0], 0, extension);
    }
    const nested = await eslint.calculateConfigForFile("packages/app/.toolrc.mjs");
    assert.equal(nested.rules["no-console"][0], 0);
    // Compare booleans: diffing a whole resolved config hangs a failing run.
    const isLinted = async (file) => (await eslint.calculateConfigForFile(file)) !== undefined;
    assert.equal(await isLinted("app.config.json"), false);
    assert.equal(await isLinted("tailwind.config.css"), false);
    assert.equal(await isLinted(".toolrc.json"), false);
  });

  it("react runs every React plugin", async () => {
    assertFires(await ruleIds("src/ReactBad.tsx"), [
      "react/forbid-elements",
      "react/no-array-index-key",
      "jsx-a11y/alt-text",
      "react-hooks/set-state-in-effect",
      "no-restricted-syntax",
      "react-you-might-not-need-an-effect/no-derived-state",
    ]);
  });

  it("astro bans set:html and checks accessibility", async () => {
    assertFires(await ruleIds("src/AstroBad.astro"), [
      "astro/no-set-html-directive",
      "astro/jsx-a11y/alt-text",
    ]);
  });

  it("astro lints <script> blocks as TypeScript where the consumer cannot resolve the TS parser", () => {
    // Run from tmpdir, where cwd can't resolve the TS parser (see src/astro.js).
    const probe = `
      import { ESLint } from ${JSON.stringify(import.meta.resolve("eslint"))};
      import astroPlugin from ${JSON.stringify(import.meta.resolve("eslint-plugin-astro"))};
      import base from ${JSON.stringify(import.meta.resolve("../src/base.js"))};
      import typescript from ${JSON.stringify(import.meta.resolve("../src/typescript.js"))};
      import astro from ${JSON.stringify(import.meta.resolve("../src/astro.js"))};
      const eslint = new ESLint({ cwd: ${JSON.stringify(cwd)}, overrideConfigFile: true, overrideConfig: [...base, ...typescript, ...astro] });
      const { processor } = await eslint.calculateConfigForFile("src/AstroBad.astro");
      console.log(processor === astroPlugin.processors["client-side-ts"]);
    `;
    const output = execFileSync(process.execPath, ["--input-type=module", "--eval", probe], {
      cwd: tmpdir(),
      encoding: "utf8",
    });
    assert.equal(output.trim(), "true");
  });

  it("playwright bans unconditional skips, title queries and hooks", async () => {
    assertFires(await ruleIds("src/login.e2e.ts"), [
      "playwright/no-skipped-test",
      "playwright/no-get-by-title",
      "playwright/no-hooks",
    ]);
  });

  it("playwright leaves Vitest *.spec files alone", async () => {
    const ids = await ruleIds("src/sum.spec.ts");
    const playwrightIds = [...ids].filter((id) => id.startsWith("playwright/"));
    assert.deepEqual(playwrightIds, []);
  });

  it("tests-vitest bans disabled tests and enforces it()", async () => {
    assertFires(await ruleIds("src/math.test.ts"), [
      "vitest/no-disabled-tests",
      "vitest/consistent-test-it",
    ]);
  });

  it("node flags callback fs APIs", async () => {
    assertFires(await ruleIds("src/node-bad.js"), ["n/prefer-promises/fs"]);
  });

  it("opinionated caps parameters and requires braces", async () => {
    assertFires(await ruleIds("src/opinionated-bad.js"), ["max-params", "curly"]);
  });

  it("scripts may log to the console", async () => {
    assert.ok(!(await ruleIds("scripts/build.js")).has("no-console"));
  });
});

describe("resolved rules", () => {
  // A changed snapshot shows which rules a change turns on, off or retunes for each fixture kind.
  const files = {
    js: "src/base-bad.js",
    typedJs: "src/typedBad.js",
    ts: "src/ts-bad.ts",
    tsx: "src/ReactBad.tsx",
    astro: "src/AstroBad.astro",
    vitest: "src/math.test.ts",
    playwright: "src/login.e2e.ts",
    script: "scripts/build.js",
  };
  for (const [kind, file] of Object.entries(files)) {
    it(`for a ${kind} file`, async (t) => {
      const { rules } = await (kind === "typedJs" ? typedJs : eslint).calculateConfigForFile(file);
      const active = Object.fromEntries(
        Object.entries(rules)
          .filter(([, setting]) => (Array.isArray(setting) ? setting[0] : setting) !== 0)
          .sort(([a], [b]) => a.localeCompare(b)),
      );
      t.assert.snapshot(active);
    });
  }
});
