import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { addSection, readSection, toBullets } from "../scripts/changelog.mjs";

const intro = "# Changelog\n\n### About\n\nIntro.\n\n";
const releases =
  "## 0.1.1\n\n### Fixes\n\n- Fix a rule\n\n## 0.1.0 \n\n- First release\n";
const changelog = `${intro}${releases}`;
const script = fileURLToPath(
  new URL("../scripts/changelog.mjs", import.meta.url),
);

/**
 * Run the script in a scratch directory that has its own changelog.
 * @param {string[]} commandArguments The command and version.
 * @param {string} input What the script reads from stdin.
 * @returns {{ status: number | null, stdout: string, stderr: string, changelog: string }} The result and the changelog afterwards.
 */
function runScript(commandArguments, input = "") {
  const cwd = mkdtempSync(join(tmpdir(), "changelog-"));
  const file = join(cwd, "CHANGELOG.md");
  writeFileSync(file, changelog);
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [script, ...commandArguments],
    { cwd, input, encoding: "utf8" },
  );

  return { status, stdout, stderr, changelog: readFileSync(file, "utf8") };
}

it("turns generated notes into bullets without mentions or contributor lists", () => {
  const generated = `## What's Changed
* Fix a rule by @someone, @other and @Copilot in https://github.com/o/r/pull/12
* Bump @o/a from 1 to 2 by @hand by @dependabot[bot] in https://github.com/o/r/pull/13

## New Contributors
* @someone made their first contribution in https://github.com/o/r/pull/12

**Full Changelog**: https://github.com/o/r/compare/v0.1.0...v0.1.1`;

  assert.equal(
    toBullets(generated),
    "- Fix a rule ([#12](https://github.com/o/r/pull/12))\n- Bump @o/a from 1 to 2 by @hand ([#13](https://github.com/o/r/pull/13))",
  );
});

it("adds a release above every earlier one", () => {
  assert.equal(
    addSection(changelog, "0.1.2", "- Add a rule"),
    `${intro}## 0.1.2\n\n- Add a rule\n\n${releases}`,
  );
  assert.throws(
    () => addSection(intro, "0.1.2", "- Add a rule"),
    /no release sections/u,
  );
});

it("reads one release, including its subheadings", () => {
  assert.equal(readSection(changelog, "0.1.1"), "### Fixes\n\n- Fix a rule");
  assert.equal(readSection(changelog, "0.1.0"), "- First release");
});

it("refuses a version with no notes", () => {
  assert.throws(() => readSection(changelog, "0.1"), /no notes for 0\.1/u);
  for (const empty of ["## 0.1.1\n\n## 0.1.0\n\n- First\n", "## 0.1.1"]) {
    assert.throws(() => readSection(empty, "0.1.1"), /no notes for 0\.1\.1/u);
  }
});

it("updates and prints the changelog from the command line", () => {
  const generated = "* Add a rule by @someone in https://github.com/o/r/pull/9";
  const added = runScript(["add", "0.1.2"], generated);

  assert.equal(added.status, 0);
  assert.equal(
    added.changelog,
    `${intro}## 0.1.2\n\n- Add a rule ([#9](https://github.com/o/r/pull/9))\n\n${releases}`,
  );
  assert.equal(
    runScript(["notes", "0.1.1"]).stdout,
    "### Fixes\n\n- Fix a rule\n",
  );
  assert.equal(runScript(["notes", "0.1.0"]).stdout, "- First release\n");
});

it("fails without touching the changelog when nothing has merged", () => {
  const result = runScript(["add", "0.1.2"]);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /No pull requests have merged/u);
  assert.equal(result.changelog, changelog);
});
