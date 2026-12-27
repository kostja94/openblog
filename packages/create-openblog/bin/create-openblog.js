#!/usr/bin/env node
"use strict";

if (require("node:fs").existsSync(require("node:path").join(__dirname, "../src/index.ts"))) {
  require("tsx/cjs");
  require("../src/index.ts");
} else {
  import("../scaffold/cli/index.js");
}
