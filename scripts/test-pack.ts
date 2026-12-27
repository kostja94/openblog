import { checkArchive } from "./check-archive";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { files } from "../packages/create-openblog/src/scaffold-files";

// Stage the package without the checkout's ignored scaffold or local installs.
const root = fs.mkdtempSync(path.join(os.tmpdir(), "openblog-pack-"));
const cli = "packages/create-openblog";
const npm = process.env.npm_execpath!;
function run(cwd: string, ...args: string[]) {
  execFileSync(process.execPath, [npm, ...args], {
    cwd, stdio: "inherit", env: { ...process.env, NODE_PATH: path.resolve("node_modules") },
  });
}
try {
  for (const name of [...files, "LICENSE", "AGENTS.md", "docs/features.md", ...["src", "scripts", "bin"].flatMap(dir =>
    fs.readdirSync(path.join(cli, dir)).filter(f => /\.(ts|js)$/.test(f)).map(f => [cli, dir, f].join("/"))),
    cli + "/package.json", cli + "/README.md"]) {
    const target = path.join(root, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(name, target);
  }
  fs.writeFileSync(path.join(root, cli, "bin/unlisted.js"), "fixture");
  for (const name of [".env.local", "scratch.log", "public/unlisted.jpg", "src/accidental.ts"])
    fs.writeFileSync(path.join(root, "templates/next", name), "fixture");
  run(path.join(root, cli), "pack", "--offline", "--pack-destination", root);
  const archive = fs.readdirSync(root).find(name => name.endsWith(".tgz"))!;
  const consumer = path.join(root, "consumer");
  fs.mkdirSync(consumer);
  fs.writeFileSync(path.join(consumer, "package.json"), "{}");
  run(consumer, "install", "--offline", "--ignore-scripts", "--no-fund", "--no-audit", "../" + archive);
  checkArchive(consumer, path.join(root, archive), "staged");
  const installed = path.join(consumer, "node_modules/create-openblog");
  const expected = JSON.parse(fs.readFileSync("package.json", "utf8")).version;
  assert.equal(archive, "create-openblog-" + expected + ".tgz");
  const version = execFileSync(process.execPath, [npm, "exec", "--offline", "--", "create-openblog", "--version"],
    { cwd: consumer, encoding: "utf8", env: { ...process.env, NODE_PATH: "" } });
  assert.equal(version.trim(), expected);
  const dest = path.join(consumer, "中文 路径", "demo-blog");
  execFileSync(process.execPath, [path.join(installed, "bin/create-openblog.js"), dest, "--no-install"],
    { cwd: consumer, stdio: "inherit", env: { ...process.env, NODE_PATH: "" } });
  execFileSync(process.execPath, ["scripts/check-docs.mjs", dest], { stdio: "inherit" });
  fs.mkdirSync(path.join(dest, "src/app/(host)/[lang]/blog"), { recursive: true });
  for (const folder of ["", "packages/core", "packages/content", "packages/themes", "packages/components"]) {
    const pkg = JSON.parse(fs.readFileSync(path.join(dest, folder, "package.json"), "utf8"));
    assert.equal(pkg.version, expected);
    assert.equal(pkg.private, true);
  }
  assert.equal(fs.readFileSync(path.join(dest, "OPENBLOG-LICENSE"), "utf8"), fs.readFileSync("LICENSE", "utf8"));
  const plan = execFileSync(process.execPath, [path.join(installed, "bin/create-openblog.js"), "integrate", dest],
    { cwd: consumer, encoding: "utf8" });
  assert.equal(JSON.parse(plan).mode, "embedded");
  assert.ok(JSON.parse(plan).conflicts.includes("src/app/blog"));
  assert.ok(JSON.parse(plan).conflicts.includes("src/app/(host)/[lang]/blog"));
  assert.equal(JSON.parse(fs.readFileSync(path.join(dest, "package.json"), "utf8")).name, "demo-blog");
  assert.match(fs.readFileSync(path.join(dest, "openblog.config.ts"), "utf8"), /name: "Demo Blog"/);
  for (const file of [".gitignore", "scripts/blog.tsx", "examples/extensions.ts", "examples/sqlite.mjs", "examples/analytics.ts", "content/blog/hello-world.md", "scripts/doctor.ts", "scripts/export-static.ts"])
    assert.ok(fs.existsSync(path.join(dest, file)), file);
  for (const file of [".env.local", "scratch.log", "unlisted.jpg", "accidental.ts", "unlisted.js"]) {
    assert.ok(!fs.readdirSync(installed, { recursive: true }).some(entry => String(entry).endsWith(file)));
  }
  console.log("Verified offline tarball installation and isolated scaffold.");
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
