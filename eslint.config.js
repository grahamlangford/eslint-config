import { defineConfig } from "eslint/config";

import base from "./src/base.js";
import node from "./src/node.js";
import opinionated from "./src/opinionated.js";
import scripts from "./src/scripts.js";
import security from "./src/security.js";
import tests from "./src/tests.js";

export default defineConfig(
  // The consumer check type-checks the declarations; no TypeScript parser is set up here.
  { ignores: ["test/fixture/**", ".claude/worktrees/**", "src/**/*.d.ts"] },
  base,
  node,
  security,
  opinionated,
  { files: ["test/**"], extends: [tests] },
  scripts,
);
