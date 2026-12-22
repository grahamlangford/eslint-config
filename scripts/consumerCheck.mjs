// Catches what the unit tests cannot: files missing from the tarball, misplaced
// dependencies, type declarations that don't compile, and peer floors that no longer work.
//
// Usage: node scripts/consumerCheck.mjs <tarball> <floor|latest|npm>
//   floor:  every peer at the lowest version its range allows
//   latest: every peer at the highest version its range allows
//   npm:    as latest, but installed with npm and the overrides the README gives

import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const [tarballArgument, variant] = process.argv.slice(2);
if (!tarballArgument || !["floor", "latest", "npm"].includes(variant)) {
  console.error("Usage: node scripts/consumerCheck.mjs <tarball> <floor|latest|npm>");
  process.exit(64);
}

const packageManager = variant === "npm" ? "npm" : "pnpm";
const root = path.resolve(import.meta.dirname, "..");
const tarball = path.resolve(tarballArgument);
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
  (file) =>
    !alwaysPacked.has(file) &&
    !packageJson.files.some((entry) => file === entry || file.startsWith(`${entry}/`)),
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
const manifest = { name: "consumer", private: true, type: "module", dependencies };
if (packageManager === "npm") {
  // Read from the README, so this lane tests the instructions users follow.
  const readme = readFileSync(path.join(root, "README.md"), "utf8");
  const example = /### Installing with npm\n[\s\S]*?```json\n([\s\S]*?)```/.exec(readme);
  if (!example) {
    fail("no JSON example under the README's npm heading");
  }
  manifest.overrides = JSON.parse(example[1]).overrides;
}
writeFileSync(path.join(directory, "package.json"), JSON.stringify(manifest, null, 2));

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
const installArguments = {
  pnpm: ["install", "--no-frozen-lockfile", "--reporter=append-only"],
  npm: ["install", "--no-audit", "--no-fund"],
};
const install = spawnSync(packageManager, installArguments[packageManager], {
  cwd: directory,
  encoding: "utf8",
});
if (install.status !== 0) {
  fail(`${packageManager} install failed\n${install.stdout}\n${install.stderr}`);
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

// Written after the lint, which would reject a TS file outside the fixture's tsconfig.
writeFileSync(
  path.join(directory, "typecheck.ts"),
  `import { defineConfig } from "eslint/config";
${imports.join("\n")}
import { playwrightFiles } from "${packageJson.name}/playwright";
import { scriptFiles } from "${packageJson.name}/scripts";
import { testFiles } from "${packageJson.name}/tests";

export const files: string[] = [...playwrightFiles, ...scriptFiles, ...testFiles];
export default defineConfig(${subpaths.map((_, i) => `p${i}`).join(", ")});
`,
);
writeFileSync(
  path.join(directory, "tsconfig.typecheck.json"),
  JSON.stringify({
    extends: "./tsconfig.json",
    // skipLibCheck would also skip errors inside this package's own declarations.
    compilerOptions: { skipLibCheck: false },
    include: ["typecheck.ts"],
  }),
);
const typecheck = spawnSync(
  process.execPath,
  [path.join(directory, "node_modules", "typescript", "bin", "tsc"), "--project", "tsconfig.typecheck.json"],
  { cwd: directory, encoding: "utf8" },
);
if (typecheck.status !== 0) {
  fail(`type declarations failed to compile\n${typecheck.stdout}\n${typecheck.stderr}`);
}

// The scratch project is removed only on success; a failed run leaves it for debugging.
rmSync(directory, { recursive: true, force: true });
console.log(`consumer-check (${variant}): ${results.length} files linted through ${subpaths.length} subpaths, no load failures`);
