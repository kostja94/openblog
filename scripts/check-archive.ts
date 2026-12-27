import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { cliModules, files } from "../packages/create-openblog/src/scaffold-files";
import fs from "node:fs";
import path from "node:path";

export function checkArchive(consumer: string, archive: string, kind: "staged" | "workspace") {
  const installed = path.join(consumer, "node_modules/create-openblog");
  const expected = [
    "package.json", "README.md", "bin/create-openblog.js", "scaffold/LICENSE", "scaffold/AGENTS.md",
    "scaffold/docs/features.md", "scaffold/cli/package.json",
    ...cliModules.map(name => "scaffold/cli/" + name + ".js"),
    ...files.map(file => "scaffold/" + file.replace("/.gitignore", "/gitignore.template")),
  ];
  const actual = fs.readdirSync(installed, { recursive: true, encoding: "utf8" })
    .filter(file => !fs.lstatSync(path.join(installed, file)).isDirectory())
    .map(file => file.split(path.sep).join("/"));
  assert.deepEqual(actual.sort(), expected.sort(), "Unexpected CLI package contents");
  const bytes = fs.readFileSync(archive);
  const integrity = "sha512-" + createHash("sha512").update(bytes).digest("base64");
  console.log("Uncompressed tar SHA-512: " + createHash("sha512").update(gunzipSync(bytes)).digest("hex"));
  const receipt = JSON.parse(fs.readFileSync(path.join(consumer, "package-lock.json"), "utf8"));
  assert.equal(receipt.packages["node_modules/create-openblog"].integrity, integrity);
  // npm can emit platform-specific tar metadata. Also compare every installed byte.
  const entries = actual.map(file => {
    const full = path.join(installed, file);
    assert(fs.lstatSync(full).isFile(), "Not a regular file: " + file);
    return [file, createHash("sha512").update(fs.readFileSync(full)).digest("base64")];
  });
  const payload = createHash("sha512").update(JSON.stringify(entries)).digest("hex");
  console.log("Installed file manifest SHA-512: " + payload);
  const ciOutput = process.env.GITHUB_OUTPUT;
  if (process.env.GITHUB_ACTIONS === "true" && ciOutput) {
    fs.appendFileSync(ciOutput, kind + "=" + integrity + "\n" + kind + "_files=" + payload + "\n");
  }
  console.log("Verified " + actual.length + " CLI files and archive integrity " + integrity);
}
