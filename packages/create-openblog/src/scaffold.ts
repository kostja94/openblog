import fs from "node:fs";
import path from "node:path";
import { files } from "./scaffold-files.js";

// One audited list for checkout and npm. Never traverse unlisted files.
export function copyScaffold(root: string, dest: string, standalone = false) {
  for (const file of files) {
    let source = root;
    const input = path.basename(root) === "scaffold" ? file.replace("/.gitignore", "/gitignore.template") : file;
    for (const part of input.split("/")) {
      source = path.join(source, part);
      if (fs.lstatSync(source).isSymbolicLink()) throw new Error("Linked scaffold input: " + file);
    }
    const target = path.join(dest, standalone ? file.replace(/^templates\/next\//, "") : file.replace("/.gitignore", "/gitignore.template"));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
  }
}
