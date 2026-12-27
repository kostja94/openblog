import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const standalone = Boolean(process.argv[2]);
const root = standalone ? path.resolve(process.argv[2]) : fileURLToPath(new URL("../", import.meta.url));
const entries = standalone ? ["README.md", "FEATURES.md", "AGENTS.md", "docs"] :
  ["README.md", "AGENTS.md", "CONTRIBUTING.md", "INTEGRATION.md", "packages/create-openblog/README.md",
   "templates/next/README.md", "templates/next/docs", "docs", "skills", "integrations"];
let links = 0;
let documents = 0;
const errors = [];
function visit(file) {
  if (fs.statSync(file).isDirectory()) {
    for (const child of fs.readdirSync(file, { withFileTypes: true })) {
      if (!child.isSymbolicLink() && !child.name.startsWith(".")) visit(path.join(file, child.name));
    }
    return;
  }
  if (!file.endsWith(".md")) return;
  documents++;
  const original = fs.readFileSync(file, "utf8");
  const prose = original.replace(/\x60\x60\x60[\s\S]*?\x60\x60\x60/g, "").replace(/\x60[^\x60\n]*\x60/g, "");
  for (const [, href] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(?:https?:|mailto:|\/)/.test(href)) continue;
    const [name, anchor] = href.split("#");
    const target = name ? path.resolve(path.dirname(file), decodeURIComponent(name)) : file;
    const relative = path.relative(root, target);
    links++;
    if (relative.startsWith(".." + path.sep) || path.isAbsolute(relative) || !fs.existsSync(target)) {
      errors.push(path.relative(root, file) + " -> " + href);
    } else if (anchor && target.endsWith(".md")) {
      const headings = fs.readFileSync(target, "utf8").split(/\r?\n/).filter(line => /^#+ /.test(line))
        .map(line => line.replace(/^#+ /, "").toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-"));
      if (!headings.includes(decodeURIComponent(anchor))) errors.push(path.relative(root, file) + " -> " + href);
    }
  }
}
for (const entry of entries) visit(path.join(root, entry));
assert.deepEqual(errors, [], "Broken documentation links:\n" + errors.join("\n"));
console.log("Verified " + links + " relative links across " + documents + " documents.");
