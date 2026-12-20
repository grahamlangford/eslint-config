// Catches what the unit tests cannot: files missing from the tarball, misplaced
// dependencies, and peer floors that no longer work.
//
// Usage: node scripts/consumerCheck.mjs <tarball> <floor|latest>
//   floor:  every peer at the lowest version its range allows
//   latest: every peer at the highest version its range allows

import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const [tarballArg, variant] = process.argv.slice(2);
if (!tarballArg || !["floor", "latest"].includes(variant)) {
  console.error("Usage: node scripts/consumerCheck.mjs <tarball> <floor|latest>");
  process.exit(64);
}

const root = path.resolve(import.meta.dirname, "..");
const tarball = path.resolve(tarballArg);
const packageJson = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

function fail(message) {
  console.error(`consumer-check: ${message}`);
  process.exit(1);
}

// publint checks the export targets; this checks nothing extra was packed.
const packed = execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean)
  .map((entry) => entry.replace(/^package\//, ""));
const alwaysPacked = new Set(["package.json", "README.md", "LICENSE"]);
const unexpected = packed.filter(
  (file) => !alwaysPacked.has(file) && !packageJson.files.some((entry) => file.startsWith(`${entry}/`)),
);
if (unexpected.length > 0) {
  fail(`unexpected files in tarball: ${unexpected.join(", ")}`);
}

// realpath, because ESLint reports real paths and macOS puts tmpdir behind a symlink.
const directory = realpathSync(mkdtempSync(path.join(tmpdir(), "eslint-config-consumer-")));
const fixture = path.join(root, "test", "fixture");
const fixtureDirectories = ["src", "scripts"];
for (const entry of [...fixtureDirectories, "tsconfig.json"]) {
  cpSync(path.join(fixture, entry), path.join(directory, entry), { recursive: true });
}

const dependencies = { [packageJson.name]: `file:${tarball}` };
Object.assign(dependencies, packageJson.peerDependencies);
writeFileSync(
  path.join(directory, "package.json"),
  JSON.stringify({ name: "consumer", private: true, type: "module", dependencies }, null, 2),
);

// package.json lists the exports in the order the README says to apply the presets.
const subpaths = Object.keys(packageJson.exports).filter((key) => key !== "./package.json");
const imports = subpaths.map((key, i) => `import p${i} from "${path.posix.join(packageJson.name, key)}";`);
const spread = subpaths.map((key, i) =>
  key === "./typescript"
    ? `  ...p${i},\n  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },`
    : `  ...p${i},`,
);
writeFileSync(
  path.join(directory, "eslint.config.js"),
  `${imports.join("\n")}\n\nexport default [\n${spread.join("\n")}\n];\n`,
);

console.log(`consumer-check (${variant}) in ${directory}`);
for (const [name, range] of Object.entries(dependencies)) {
  console.log(`  ${name}@${range}`);
}

if (variant === "floor") {
  // The lowest published version in each range; a range's own lower bound may never have been released.
  writeFileSync(path.join(directory, "pnpm-workspace.yaml"), "resolutionMode: lowest-direct\n");
}
const install = spawnSync("pnpm", ["install", "--no-frozen-lockfile", "--reporter=append-only"], {
  cwd: directory,
  encoding: "utf8",
});
if (install.status !== 0) {
  fail(`pnpm install failed\n${install.stdout}\n${install.stderr}`);
}

// Not via the bin shim: its NODE_PATH reaches pnpm's hoisted store, which editors and the Node API don't get.
const lint = spawnSync(process.execPath, [path.join(directory, "node_modules", "eslint", "bin", "eslint.js"), "--format", "json", "."], {
  cwd: directory,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
// Exit 1 is the fixture's expected lint errors; 2 is a config or plugin load failure.
if (lint.status !== 0 && lint.status !== 1) {
  fail(`eslint exited ${lint.status}\n${lint.stderr}`);
}

const results = JSON.parse(lint.stdout);
const linted = new Set(results.map((result) => path.relative(directory, result.filePath)));
const expected = fixtureDirectories.flatMap((sub) =>
  readdirSync(path.join(directory, sub)).map((file) => path.join(sub, file)),
);
const skipped = expected.filter((file) => !linted.has(file));
if (skipped.length > 0) {
  fail(`files not linted: ${skipped.join(", ")}`);
}

const fatal = results.flatMap((result) =>
  result.messages
    .filter((message) => message.fatal)
    .map((message) => `${path.relative(directory, result.filePath)}: ${message.message}`),
);
if (fatal.length > 0) {
  fail(`parse or load failures:\n${fatal.join("\n")}`);
}

// The scratch project is removed only on success; a failed run leaves it for debugging.
rmSync(directory, { recursive: true, force: true });
console.log(`consumer-check (${variant}): ${results.length} files linted through ${subpaths.length} subpaths, no load failures`);
