import assert from "node:assert/strict";
import { it } from "node:test";
import { addSection, readSection, toBullets } from "../scripts/changelog.mjs";

const changelog = "# Changelog\n\nIntro.\n\n## 0.1.0\n\n- First release\n";

it("turns generated notes into bullets without mentions or contributor lists", () => {
  const generated = `## What's Changed
* Fix a rule by @someone in https://github.com/o/r/pull/12
* Bump a by b by @dependabot[bot] in https://github.com/o/r/pull/13

## New Contributors
* @someone made their first contribution in https://github.com/o/r/pull/12

**Full Changelog**: https://github.com/o/r/compare/v0.1.0...v0.1.1`;

  assert.equal(
    toBullets(generated),
    "- Fix a rule ([#12](https://github.com/o/r/pull/12))\n- Bump a by b ([#13](https://github.com/o/r/pull/13))",
  );
});

it("adds a release above the previous one and reads each back", () => {
  const updated = addSection(changelog, "0.1.1", "- Fix a rule");

  assert.equal(
    updated,
    "# Changelog\n\nIntro.\n\n## 0.1.1\n\n- Fix a rule\n\n## 0.1.0\n\n- First release\n",
  );
  assert.equal(readSection(updated, "0.1.1"), "- Fix a rule");
  assert.equal(readSection(updated, "0.1.0"), "- First release");
});

it("refuses a version with no notes", () => {
  assert.throws(() => readSection(changelog, "0.1"), /no notes for 0\.1/u);
  assert.throws(
    () => readSection("## 0.1.1\n\n## 0.1.0\n\n- First\n", "0.1.1"),
    /no notes for 0\.1\.1/u,
  );
});
