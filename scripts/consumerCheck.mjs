// Installs a packed tarball into a scratch project, as a consumer would, and lints
// the test fixture through the public subpaths. This catches what the unit tests
// cannot: files left out of the tarball, dependencies declared in the wrong place,
// and peer ranges whose floors no longer work.
//
// Usage: node scripts/consumerCheck.mjs <tarball> <floor|latest>
//   floor:  every peer at the lowest version its range allows
//   latest: every peer at the highest version its range allows

import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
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

// 1. The tarball holds exactly the published files, and every export target is among them.
const packed = execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean)
  .map((entry) => entry.replace(/^package\//, ""));
const unexpected = packed.filter(
  (file) => !/^(?:package\.json|README\.md|LICENSE|src\/[\w-]+\.js)$/.test(file),
);
if (unexpected.length > 0) {
  fail(`unexpected files in tarball: ${unexpected.join(", ")}`);
}
for (const target of Object.values(packageJson.exports)) {
  if (!packed.includes(target.replace(/^\.\//, ""))) {
    fail(`export target missing from tarball: ${target}`);
  }
}

// 2. A scratch project with the fixture and every peer installed.
// The lowest published version in the range: a range's own lower bound may never have been released.
function floorOf(name, range) {
  const versions = JSON.parse(
    execFileSync("npm", ["view", `${name}@${range}`, "version", "--json"], { encoding: "utf8" }),
  );
  const floor = [versions].flat()[0];
  if (!floor) {
    fail(`no published version of ${name} matches "${range}"`);
  }
  return floor;
}

// realpath, because ESLint reports real paths and macOS puts tmpdir behind a symlink.
const directory = realpathSync(mkdtempSync(path.join(tmpdir(), "eslint-config-consumer-")));
const fixture = path.join(root, "test", "fixture");
for (const entry of ["src", "scripts", "tsconfig.json"]) {
  cpSync(path.join(fixture, entry), path.join(directory, entry), { recursive: true });
}

const dependencies = { [packageJson.name]: `file:${tarball}` };
for (const [name, range] of Object.entries(packageJson.peerDependencies)) {
  dependencies[name] = variant === "floor" ? floorOf(name, range) : range;
}
writeFileSync(
  path.join(directory, "package.json"),
  JSON.stringify({ name: "consumer", private: true, type: "module", dependencies }, null, 2),
);

const subpaths = Object.keys(packageJson.exports).filter((key) => key !== "./package.json");
const order = [".", "./typescript", "./react", "./astro", "./node", "./security", "./opinionated", "./tests", "./tests-vitest", "./playwright", "./scripts"];
if (order.length !== subpaths.length || !subpaths.every((key) => order.includes(key))) {
  fail(`the preset order here does not match package.json exports: ${subpaths.join(", ")}`);
}
const imports = order.map((key, i) => `import p${i} from "${path.posix.join(packageJson.name, key)}";`);
const spread = order.map((key, i) =>
  key === "./typescript"
    ? `  ...p${i},\n  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },`
    : `  ...p${i},`,
);
writeFileSync(
  path.join(directory, "eslint.config.js"),
  `${imports.join("\n")}\n\nexport default [\n${spread.join("\n")}\n];\n`,
);

console.log(`consumer-check (${variant}) in ${directory}`);
for (const [name, spec] of Object.entries(dependencies)) {
  console.log(`  ${name}@${spec}`);
}

const install = spawnSync("pnpm", ["install", "--no-frozen-lockfile", "--reporter=append-only"], {
  cwd: directory,
  encoding: "utf8",
});
if (install.status !== 0) {
  fail(`pnpm install failed\n${install.stdout}\n${install.stderr}`);
}

// 3. Lint the fixture. ESLint exits 1 for lint errors, which the fixture is full of;
// exit 2 means a config or plugin failed to load.
const lint = spawnSync(process.execPath, [path.join(directory, "node_modules", "eslint", "bin", "eslint.js"), "--format", "json", "."], {
  cwd: directory,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
if (lint.status !== 0 && lint.status !== 1) {
  fail(`eslint exited ${lint.status}\n${lint.stderr}`);
}

const results = JSON.parse(lint.stdout);
const linted = new Set(results.map((result) => path.relative(directory, result.filePath)));
const expected = ["src", "scripts"].flatMap((sub) =>
  readdirSync(path.join(directory, sub)).map((file) => path.join(sub, file)),
);
const skipped = expected.filter((file) => !linted.has(file));
if (skipped.length > 0) {
  fail(`files not linted: ${skipped.join(", ")}`);
}

const fatal = results.flatMap((result) =>
  result.messages
    .filter((message) => message.fatal || !message.ruleId)
    .map((message) => `${path.relative(directory, result.filePath)}: ${message.message}`),
);
if (fatal.length > 0) {
  fail(`parse or load failures:\n${fatal.join("\n")}`);
}

console.log(`consumer-check (${variant}): ${results.length} files linted through ${order.length} subpaths, no load failures`);
