# @grahamlangford/eslint-config

ESLint flat-config presets that a project opts into one concern at a time. Each preset is a plain array of config objects, imported from its own subpath, so a project only installs and loads the plugins for the presets it uses.

Requires ESLint 10.4 or later, and Node `^22.22.2` or `>=24.15.0`. `/astro` needs Node `^22.22.3`, `^24.16.0` or `>=26.3.0`.

## Presets

| Import | What it holds | Extra packages to install |
|---|---|---|
| `@grahamlangford/eslint-config` | `base`: core correctness rules, promise, import-x, regexp, a few sonarjs rules, unicorn's bug-catching rules, and checks on `eslint-disable` comments | none |
| `/typescript` | typescript-eslint `strictTypeChecked` with tuned options, and a ban on disabling the type-safety rules | `typescript` (`<6.1`) |
| `/typescript-js` | For `.js` files that TypeScript checks through JSDoc: the type-aware rules, and no JSDoc descriptions required. Needs `/typescript` | none |
| `/react` | eslint-plugin-react, react-hooks, you-might-not-need-an-effect, jsx-a11y strict, browser globals, a `dangerouslySetInnerHTML` ban, React taste rules | `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-react-you-might-not-need-an-effect`, `eslint-plugin-jsx-a11y` |
| `/astro` | eslint-plugin-astro with jsx-a11y strict and a `set:html` ban. Needs `/typescript` | `eslint-plugin-astro`, `eslint-plugin-jsx-a11y` |
| `/node` | eslint-plugin-n rules and Node globals, for code that runs on Node | none |
| `/security` | no-unsanitized, eslint-plugin-security without its noisiest rules, and the eval bans | none |
| `/opinionated` | Taste that needs no framework plugin: complexity caps, `curly`, `prefer-await-to-then`, `filename-case`, `name-replacements`, JSDoc format | none |
| `/tests` | Runner-neutral relaxations for test files | none |
| `/tests-vitest` | Vitest's recommended set, plus bans on skipped and commented-out tests | `@vitest/eslint-plugin` |
| `/playwright` | For `e2e/**` and `*.e2e.{ts,js}`: Playwright's recommended set, stricter matchers, a ban on unconditional skips, `no-hooks` | `eslint-plugin-playwright` |
| `/scripts` | Relaxations for `scripts/**` and JS or TS config files, meaning `*.config.*` and dotfiles such as `.prettierrc.mjs` | none |

Unicorn's style rules, such as `no-array-reduce`, aren't in any preset, apart from `filename-case` and `name-replacements` in `/opinionated`. Taste rules that need a framework plugin, such as `react/forbid-elements` and `playwright/no-hooks`, live in that framework's preset.

## Usage

```sh
pnpm add -D eslint @grahamlangford/eslint-config
```

The presets ship type declarations. To write the config as `eslint.config.ts`, also install `jiti`, which ESLint needs to load it, and with `/typescript`, include the file in your tsconfig.

```js
// eslint.config.js
import { defineConfig } from "eslint/config";
import base from "@grahamlangford/eslint-config";
import astro from "@grahamlangford/eslint-config/astro";
import node from "@grahamlangford/eslint-config/node";
import opinionated from "@grahamlangford/eslint-config/opinionated";
import playwright from "@grahamlangford/eslint-config/playwright";
import react from "@grahamlangford/eslint-config/react";
import scripts, { scriptFiles } from "@grahamlangford/eslint-config/scripts";
import security from "@grahamlangford/eslint-config/security";
import tests from "@grahamlangford/eslint-config/tests";
import typescript from "@grahamlangford/eslint-config/typescript";

export default defineConfig(
  { ignores: ["dist/**"] },
  base,
  typescript,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
  react,
  astro,
  security,
  opinionated,
  { files: scriptFiles, extends: [node] },
  scripts,
  tests,
  playwright,
);
```

### Installing with npm

Some plugins that `/react` and `/astro` need don't list ESLint 10 as a supported peer yet, so npm stops with `ERESOLVE`. Before installing, add `eslint` to `devDependencies` and point those plugins at it in `package.json`:

```json
{
  "devDependencies": {
    "eslint": "^10.4.0"
  },
  "overrides": {
    "eslint-plugin-jsx-a11y": { "eslint": "$eslint" },
    "eslint-plugin-react": { "eslint": "$eslint" }
  }
}
```

`/astro` alone needs only the `eslint-plugin-jsx-a11y` entry. pnpm needs none of this.

### Order matters

A rule's options replace earlier ones instead of merging, and a later config wins.

1. `base` first. The other presets assume its plugins are registered.
2. `typescript`, then the one-line `tsconfigRootDir` block, then framework presets.
3. `security`, then `opinionated`, then `typescript-js` if you use it.
4. `scripts`, `tests`, `tests-vitest` and `playwright` last. They turn rules off for their files, so anything after them would turn those rules back on.

### Choosing files

`node` applies everywhere unless you scope it with `{ files, extends: [node] }`.

`tests`, `tests-vitest`, `playwright` and `scripts` have default globs. Wrapping one of them with `extends` only narrows those defaults, because ESLint keeps the files that match both. To replace them, map the preset's `files`:

```js
...playwright.map((config) => ({ ...config, files: ["tests/e2e/**/*.ts"] })),
```

The default globs are exported as `testFiles` from `/tests`, `playwrightFiles` from `/playwright` and `scriptFiles` from `/scripts`.

### Things to know

- `/react` sets `no-restricted-syntax` to ban `dangerouslySetInnerHTML`. A project that sets its own `no-restricted-syntax` replaces that ban, so restate it there.
- `eslint-plugin-react` 7.37.5 calls context methods that ESLint 10 removed, so `/react` wraps its configs with `@eslint/compat`'s `fixupConfigRules`.
- TypeScript 6.1 and later, including 7, aren't supported, because typescript-eslint doesn't support them. This also applies to JavaScript projects that use `/tests`, `/tests-vitest` or `/playwright`, which load typescript-eslint.
- `/react` and `/node` set globals for ordinary source files. `/astro` and `/playwright` set them only for their own files, and `/tests-vitest` sets only Vitest's. In other plain JavaScript, `no-undef` reports names such as `document` and `fetch`, so set `languageOptions.globals` from the `globals` package.
- `/tests-vitest` needs TypeScript 6, because `@vitest/eslint-plugin` requires it.
- `/scripts` also matches TypeScript config files such as `vite.config.ts`, which need `/typescript` to parse.
- `/typescript` gives plain `.js` files no type-aware rules, because they usually sit outside the tsconfig. If yours are type-checked, add `/typescript-js`. Every JS file ESLint lints, `eslint.config.js` included, must then be in the tsconfig with `allowJs` on, or it fails to parse. `include` wildcards skip dotfiles, so list files such as `.prettierrc.mjs` by name.
- Formatting is the project's job. If a project adds formatting rules, it can put `eslint-config-prettier` last itself.

## Versioning

Before 1.0, a minor release can report new errors, drop support for a dependency version or change the preset order. A patch release doesn't. The bundled plugins are pinned to exact versions, so their new rules arrive only with a release of this package. Plugins you install yourself, such as `eslint-plugin-react`, can add rules when you update them. [CHANGELOG.md](./CHANGELOG.md) lists what changed.

## Development

```sh
pnpm test          # lint fixtures with every preset and compare resolved rules to snapshots
pnpm test:update   # rewrite the snapshots after an intended rule change
pnpm lint          # lint this repo with its own presets
pnpm lint:package  # check package.json and the packed files with publint
pnpm inspect       # browse the resolved config in @eslint/config-inspector
```

A changed snapshot in `test/presets.test.js.snapshot` shows which rules a change turns on, off or retunes for each fixture file kind.

`scripts/consumerCheck.mjs` installs a packed tarball into a scratch project, lints the fixture through the public subpaths and type-checks their declarations. CI runs it with every peer at the bottom of its range on the lowest Node every preset supports, and at the top of its range on Node 24 with both pnpm and npm, and again weekly so a new plugin release that breaks a preset shows up without a commit:

```sh
dir=$(mktemp -d) && pnpm pack --pack-destination "$dir" && node scripts/consumerCheck.mjs "$dir"/*.tgz floor
```

### Releasing

1. Run the [Prepare release](https://github.com/grahamlangford/eslint-config/actions/workflows/prepare-release.yml) workflow on `main` and pick `patch`, `minor` or `major`. It pushes a branch with the new version and a changelog section listing the merged PRs.
2. Open the PR from the link in the run's summary, rewrite the changelog section if it needs it, and merge. If another PR merges first, add it to the section, because the next release won't list it.
3. `release.yml` tags the merge and creates a GitHub release from that section. `publish.yml` then checks the package and, once you approve the `npm` deployment, stages it on npm.
4. With npm 11.15 or later, find the stage ID with `npm stage list`, then run `npm stage download <stage-id>` and check that the files are what you expect.
5. Approve it with 2FA in the Staged Packages tab on npmjs.com, or with `npm stage approve <stage-id>`. Nobody can install it until then.

npm trusts the workflow file and its `npm` environment directly, so there is no token to store. Renaming either one breaks publishing until the trusted publisher on npmjs.com is replaced.

## License

MIT
