import fs from "fs";
import path from "path";
import { authorProfileSchema, type AuthorProfile } from "@openblog/core";

export function loadAuthorDirectory(contentDir: string): Map<string, AuthorProfile> {
  const directory = path.resolve(contentDir, "../authors");
  const profiles = new Map<string, AuthorProfile>();
  const slugs = new Set<string>();
  if (!fs.existsSync(directory)) return profiles;
  for (const file of fs.readdirSync(directory).filter((name) => name.endsWith(".json")).sort()) {
    const author = authorProfileSchema.parse(JSON.parse(fs.readFileSync(path.join(directory, file), "utf8")));
    if (path.basename(file, ".json") !== author.id) throw new Error(`Author filename must match id: ${file}`);
    if (profiles.has(author.id) || slugs.has(author.slug)) throw new Error(`Duplicate author identity or page slug: ${file}`);
    profiles.set(author.id, author);
    slugs.add(author.slug);
  }
  return profiles;
}

export function resolvePostAuthors(ids: string[], directory: Map<string, AuthorProfile>): AuthorProfile[] {
  return ids.map((id) => {
    const author = directory.get(id);
    if (!author) throw new Error(`Unknown author ID: ${id}. Add its profile in content/authors.`);
    return author;
  });
}
