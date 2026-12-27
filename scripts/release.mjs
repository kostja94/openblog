import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
const root = read("package.json");
const lock = read("package-lock.json");
const args = process.argv.slice(2);
const sync = args[0] === "--set" && args.length === 2;
assert(sync || !args.length, "Usage: node scripts/release.mjs [--set X.Y.Z]");
const version = sync ? args[1] : root.version;
assert(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version), "Expected a numeric release target");
assert.equal(lock.lockfileVersion, 3);
assert.equal(lock.name, root.name);
assert.deepEqual(root.workspaces, ["packages/*", "templates/next"]);

const dirs = ["", "templates/next", ...fs.readdirSync("packages").filter(name =>
  fs.existsSync(path.join("packages", name, "package.json"))).map(name => "packages/" + name)];
const projects = dirs.map(dir => ({ dir, file: path.join(dir, "package.json"), pkg: read(path.join(dir, "package.json")) }));
const names = new Set(projects.map(({ pkg }) => pkg.name));
assert.equal(names.size, projects.length, "Duplicate project names");
assert.deepEqual([...names].sort(), ["@openblog/components", "@openblog/content", "@openblog/core", "@openblog/themes",
  "create-openblog", "openblog", "openblog-template"]);
const pending = [];
if (sync) lock.version = version;
assert.equal(lock.version, version, "Lock header version");
for (const { dir, file, pkg } of projects) {
  const record = lock.packages[dir];
  assert(record, "Missing lock entry for " + file);
  assert.equal(record.name ?? path.basename(dir), pkg.name, file);
  if (pkg.name === "create-openblog") {
    assert(!pkg.private && pkg.license === "MIT" && !pkg.dependencies, "CLI must be independently installable");
    assert.deepEqual(pkg.files, ["bin/create-openblog.js", "scaffold"]);
    assert.equal(pkg.scripts.prepack, "tsx scripts/bundle-scaffold.ts");
    assert.equal(pkg.bin["create-openblog"], "./bin/create-openblog.js");
  } else assert.equal(pkg.private, true, file + " must remain private");
  if (!pkg.name.startsWith("@openblog/")) assert.equal(pkg.engines.node, root.engines.node, file + " node engine");
  if (dir) {
    const link = lock.packages["node_modules/" + pkg.name];
    assert(link?.link && link.resolved === dir, "Missing workspace link: " + pkg.name);
  }
  let text = fs.readFileSync(file, "utf8");
  if (sync) {
    text = text.replace(/"version": "[^"]+"/, '"version": "' + version + '"');
    pkg.version = record.version = version;
  }
  assert.equal(pkg.version, version, file);
  assert.equal(record.version, version, "Locked " + file);
  for (const field of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies", "engines"]) {
    for (const name of Object.keys(pkg[field] ?? {})) {
      if (!name.startsWith("@openblog/")) continue;
      assert(names.has(name), "Unknown internal dependency " + name);
      if (sync) {
        text = text.replaceAll(JSON.stringify(name) + ": " + JSON.stringify(pkg[field][name]),
          JSON.stringify(name) + ": " + JSON.stringify(version));
        pkg[field][name] = record[field][name] = version;
      }
      assert.equal(pkg[field][name], version, file + " -> " + name);
    }
    assert.deepEqual(pkg[field], record[field], "Lock mismatch: " + file + " " + field);
  }
  assert.deepEqual(JSON.parse(text), pkg, file);
  pending.push([file, text]);
}
const external = Object.entries(lock.packages).filter(([dir, value]) => dir.includes("node_modules/") && !value.link);
for (const [dir, value] of external) {
  if (value.inBundle) {
    const cut = dir.lastIndexOf("/node_modules/");
    const parent = lock.packages[dir.slice(0, cut)];
    assert(cut > 0 && parent?.integrity && parent.bundleDependencies?.includes(dir.slice(cut + 14)),
      "Undeclared bundled dependency: " + dir);
    continue;
  }
  assert(/^sha512-[A-Za-z0-9+/]{86}==$/.test(value.integrity) && value.resolved?.startsWith("https://registry.npmjs.org/"), "Unpinned dependency: " + dir);
}
// npm 10 requires the shared WASM runtime even on non-WASM hosts.
if (external.some(([, entry]) => entry.dependencies?.["@emnapi/runtime"] && !entry.inBundle)) {
  assert(lock.packages["node_modules/@emnapi/runtime"]?.integrity, "Missing optional WASM runtime");
}
const template = lock.packages["templates/next"];
assert.equal(template.devDependencies.eslint, root.devDependencies.eslint);
assert.equal(template.devDependencies["@next/eslint-plugin-next"], template.dependencies.next);
assert.equal(lock.packages["node_modules/eslint"].version, root.devDependencies.eslint);
assert(fs.existsSync("templates/next/src/proxy.ts") && !fs.existsSync("templates/next/src/middleware.ts"),
  "The Next.js template must use a single proxy entry");
for (const name of ["next", "react", "react-dom"]) {
  const pin = template.dependencies[name];
  assert.equal(root.devDependencies[name], pin, "Root must match template: " + name);
  assert.equal(lock.packages["node_modules/" + name]?.version, pin, "Unexpected root version: " + name);
  for (const dir of dirs.filter(Boolean)) {
    assert(!lock.packages[dir + "/node_modules/" + name], "Duplicate runtime under " + dir + ": " + name);
  }
}
for (const platform of ["win32-x64-msvc", "linux-x64-gnu"]) {
  for (const [owner, name] of [
    ["@tailwindcss/oxide", "@tailwindcss/oxide-" + platform],
    ["lightningcss", "lightningcss-" + platform],
    ["next", "@next/swc-" + platform],
    ["@biomejs/biome", "@biomejs/cli-" + platform.split("-").slice(0, 2).join("-")],
    ["sharp", "@img/sharp-" + platform.split("-").slice(0, 2).join("-")],
  ]) {
    const expected = lock.packages["node_modules/" + owner]?.optionalDependencies?.[name];
    assert(expected && lock.packages["node_modules/" + name]?.version === expected,
      "Absent or mismatched native dependency: " + name);
  }
}
if (sync) {
  for (const [file, text] of pending) fs.writeFileSync(file, text);
  fs.writeFileSync("package-lock.json", JSON.stringify(lock, null, 2) + "\n");
}
console.log("OpenBlog " + version + ": verified " + projects.length + " manifests, one CLI and " + external.length + " external lock entries.");
