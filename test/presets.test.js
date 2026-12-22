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
    const [{ messages }] = await allTyped.lintFiles(["src/typedBad.js"]);
    // The number in a template on line 4 is fine only under the tuned options.
    assert.deepEqual(messages.map((m) => [m.line, m.ruleId]), [
      [4, "@typescript-eslint/no-floating-promises"],
    ]);
    for (const extension of ["js", "jsx", "mjs", "cjs"]) {
      const { rules } = await allTyped.calculateConfigForFile(`src/typedBad.${extension}`);
      assert.equal(rules["@typescript-eslint/no-floating-promises"][0], 2, extension);
    }
  });

  it("TypeScript generators need no @yields tag", async () => {
    const code = '/** Lists names. */\nexport function* names(): Generator<string> {\n  yield "x";\n}\n';
    const [{ messages }] = await eslint.lintText(code, { filePath: "src/cycleTsB.ts" });
    assert.deepEqual(messages, []);
  });

  it("TypeScript rejects @extends and @augments, which repeat the class syntax", async () => {
    for (const tag of ["extends", "augments"]) {
      const code = `/** @${tag} Map */\nexport class Registry extends Map {}\n`;
      const [{ messages }] = await eslint.lintText(code, { filePath: "src/cycleTsB.ts" });
      assert.deepEqual(messages.map((m) => m.ruleId), ["jsdoc/check-tag-names"], tag);
    }
  });

  it("only test files relax the type-safety and raw-HTML rules", async () => {
    const levels = async (file) => {
      const { rules } = await allTyped.calculateConfigForFile(file);
      return [
        "@typescript-eslint/no-explicit-any",
        "@typescript-eslint/no-non-null-assertion",
        "@typescript-eslint/no-unsafe-argument",
        "@typescript-eslint/no-unsafe-assignment",
        "@typescript-eslint/no-unsafe-call",
        "@typescript-eslint/no-unsafe-member-access",
        "@typescript-eslint/no-unsafe-return",
        "no-unsanitized/method",
        "no-unsanitized/property",
      ].map((rule) => rules[rule][0]);
    };
    for (const file of ["scripts/build.js", "scripts/build.ts", "tool.config.js", "vite.config.ts", ".toolrc.mjs"]) {
      assert.deepEqual(await levels(file), Array(9).fill(2), file);
    }
    for (const file of ["src/math.test.js", "src/math.test.ts", "scripts/build.test.ts", "src/login.e2e.ts"]) {
      assert.deepEqual(await levels(file), Array(9).fill(0), file);
    }
    const { rules } = await allTyped.calculateConfigForFile("scripts/build.ts");
    assert.equal(rules["no-console"][0], 0);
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

  it("opinionated bans unclear short names but allows standard terms", async () => {
    const banned = "e ev evt acc arg doc err ext exts mod num obj prev str vars".split(" ");
    for (const name of banned) {
      const [{ messages }] = await eslint.lintText(`export const f = (${name}) => ${name};\n`, {
        filePath: "src/handler.js",
      });
      assert.deepEqual(messages.map((m) => m.ruleId), ["unicorn/name-replacements"], name);
    }
    for (const name of ["args", "props", "params", "ref", "env", "src", "db", "fn", "i", "j"]) {
      const [{ messages }] = await eslint.lintText(`export const f = (${name}) => ${name};\n`, {
        filePath: "src/handler.js",
      });
      assert.deepEqual(messages, [], name);
    }
  });

  it("opinionated bans reassigning a parameter, not changing its properties", async () => {
    const code = "export const f = (node) => {\n  node.a = 1;\n  node = null;\n  return node;\n};\n";
    const [{ messages }] = await eslint.lintText(code, { filePath: "src/reassign.js" });
    assert.deepEqual(messages.filter((m) => m.ruleId === "no-param-reassign").map((m) => m.line), [3]);
  });

  it("typescript-js keeps security's eval ban", async () => {
    const { rules } = await allTyped.calculateConfigForFile("src/typedBad.js");
    assert.equal(rules["no-implied-eval"][0], 2);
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
    const [config] = await eslint.lintText("export const f = (env) => env;\n", { filePath: "tool.config.js" });
    assert.deepEqual(config.messages, []);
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
      const { rules } = await (kind === "typedJs" ? allTyped : eslint).calculateConfigForFile(file);
      const active = Object.fromEntries(
        Object.entries(rules)
          .filter(([, setting]) => (Array.isArray(setting) ? setting[0] : setting) !== 0)
          .sort(([a], [b]) => a.localeCompare(b)),
      );
      t.assert.snapshot(active);
    });
  }
});
