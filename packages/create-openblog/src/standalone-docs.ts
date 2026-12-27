import fs from "node:fs";
import path from "node:path";

/** Derive the portable contract from the maintained repository source, not a second template. */
export function writeStandaloneDocs(sourceRoot: string, targetDir: string) {
  const source = fs.readFileSync(path.join(sourceRoot, "AGENTS.md"), "utf8");
  const start = source.indexOf("## Content root");
  const end = source.indexOf("## Chrome integration", start);
  if (start < 0 || end < 0) throw new Error("OpenBlog content contract sections are missing");
  const contract = source.slice(start, end).replaceAll("templates/next/", "").replaceAll("docs/features.md", "FEATURES.md");
  const target = path.join(targetDir, "AGENTS.md");
  const frameworkRules = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : "";
  fs.writeFileSync(target, `# OpenBlog project instructions\n\nThis is a standalone Git-backed blog. Edit openblog.config.ts and content files in this project; keep the local packages intact unless changing the infrastructure. Read [FEATURES.md](./FEATURES.md) for supported features and behavior.\n\n${contract}\n## Verification\n\nRun npm run check before finishing. It lints, validates content/assets/references, builds the site, and checks emitted metadata. Set SITE_URL for deployment; an explicit site.url overrides it. Chrome origins inherit the site origin unless intentionally configured for another product site.\n\n${frameworkRules}`, "utf8");
  const features = fs.readFileSync(path.join(sourceRoot, "docs/features.md"), "utf8")
    .replaceAll("../AGENTS.md#x-twitter-embeds", "https://github.com/kostja94/openblog/blob/main/AGENTS.md#x-twitter-embeds")
    .replaceAll("../AGENTS.md", "./AGENTS.md")
    .replaceAll("./component-model.md", "https://github.com/kostja94/openblog/blob/main/docs/component-model.md");
  fs.writeFileSync(path.join(targetDir, "FEATURES.md"), features, "utf8");
  const readme = path.join(targetDir, "README.md");
  fs.writeFileSync(readme, fs.readFileSync(readme, "utf8").replaceAll("../../AGENTS.md", "./AGENTS.md").replaceAll("../../docs/features.md", "./FEATURES.md"), "utf8");
}
