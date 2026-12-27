import ts from "typescript";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import { cliModules } from "../src/scaffold-files.js";
import { copyScaffold } from "../src/scaffold.js";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const monorepoRoot = path.resolve(packageRoot, "../..");
const scaffoldRoot = path.join(packageRoot, "scaffold");

const templateSource = path.join(monorepoRoot, "templates/next");
const packagesSource = path.join(monorepoRoot, "packages");

if (!fs.existsSync(templateSource)) {
  throw new Error(`Missing template source: ${templateSource}`);
}

if (!fs.existsSync(packagesSource)) {
  throw new Error(`Missing packages source: ${packagesSource}`);
}

if (fs.existsSync(scaffoldRoot)) {
  fs.rmSync(scaffoldRoot, { recursive: true, force: true });
}

fs.mkdirSync(scaffoldRoot, { recursive: true });

copyScaffold(monorepoRoot, scaffoldRoot);

fs.copyFileSync(path.join(monorepoRoot, "LICENSE"), path.join(scaffoldRoot, "LICENSE"));

const featuresSource = path.join(monorepoRoot, "docs/features.md");
fs.mkdirSync(path.join(scaffoldRoot, "docs"), { recursive: true });
fs.copyFileSync(featuresSource, path.join(scaffoldRoot, "docs/features.md"));
fs.copyFileSync(path.join(monorepoRoot, "AGENTS.md"), path.join(scaffoldRoot, "AGENTS.md"));

const cli = path.join(scaffoldRoot, "cli");
fs.mkdirSync(cli);
fs.writeFileSync(path.join(cli, "package.json"), JSON.stringify({ type: "module" }));
for (const name of cliModules) {
  const source = fs.readFileSync(path.join(packageRoot, "src", name + ".ts"), "utf8");
  const result = ts.transpileModule(source, { compilerOptions: {
    newLine: ts.NewLineKind.LineFeed, module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022,
  } });
  fs.writeFileSync(path.join(cli, name + ".js"), result.outputText);
}

console.log(`Bundled scaffold assets to ${scaffoldRoot}`);
