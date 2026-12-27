import { readFileSync } from "node:fs";
import { integrationPlan } from "./integrate.js";
import { createProject } from "./create-project.js";
import { parseArgs } from "./parse-args.js";

async function main(): Promise<void> {
  try {
    if (["-v", "--version"].includes(process.argv[2])) {
      const location = new URL(import.meta.url);
      const file = new URL(location.pathname.endsWith("/cli/index.js") ? "../../package.json" : "../package.json", location);
      console.log(JSON.parse(readFileSync(file, "utf8")).version);
      return;
    }
    if (process.argv[2] === "integrate") {
      console.log(JSON.stringify(integrationPlan(process.argv[3] ?? "."), null, 2));
      return;
    }
    const options = parseArgs(process.argv.slice(2));
    createProject(options);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`\n✗ ${message}\n`);
    process.exit(1);
  }
}

main();
