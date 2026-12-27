import fs from "fs";
import path from "path";

const DEFAULT_EXCLUDE_DIRS = new Set(["node_modules", ".next"]);
const DEFAULT_EXCLUDE_FILES = new Set(["package-lock.json"]);

export interface CopyDirOptions {
  excludeDirs?: Set<string>;
  excludeFiles?: Set<string>;
  excludeSuffixes?: string[];
}

export function copyDir(src: string, dest: string, options: CopyDirOptions = {}): void {
  const excludeDirs = options.excludeDirs ?? DEFAULT_EXCLUDE_DIRS;
  const excludeFiles = options.excludeFiles ?? DEFAULT_EXCLUDE_FILES;
  const excludeSuffixes = options.excludeSuffixes ?? [];

  // Traverse only included directories. Keep the synchronous scaffold API.
  const relative = path.relative(src, dest);
  if (!relative || (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep))) {
    throw new Error("Cannot copy a scaffold into itself");
  }

  function visit(from: string, to: string): void {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
      const name = entry.name;
      if (excludeDirs.has(name) || excludeFiles.has(name) || excludeSuffixes.some((suffix) => name.endsWith(suffix))) {
        continue;
      }
      const source = path.join(from, name);
      const target = path.join(to, name);
      if (entry.isDirectory()) visit(source, target);
      else if (entry.isFile()) fs.copyFileSync(source, target);
      else throw new Error("Unsupported scaffold entry: " + source);
    }
  }
  visit(src, dest);
}
