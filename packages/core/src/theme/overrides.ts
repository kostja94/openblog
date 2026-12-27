import type { ThemeOverrides } from "./types";

export function themeDeclarations(overrides: ThemeOverrides) {
  const rules: string[] = [];
  for (const [group, values] of Object.entries(overrides)) {
    const prefix = group === "colors" ? "color-" : group === "typography" ? "font-" : "";
    if (!["colors", "typography", "spacing"].includes(group)) throw new Error("Unsupported theme group");
    for (const [key, value] of Object.entries(values as Record<string, string>)) {
      if (!/^[a-z][a-z0-9-]*$/.test(key) || typeof value !== "string" ||
          !/^[\p{L}\p{N} #,.'"%()+/-]+$/u.test(value) || /url\s*\(|\/\*|\*\//i.test(value) ||
          (group === "spacing" && !/^(content-max|container-max|radius-(sm|md|lg)|space-[a-z0-9-]+)$/.test(key)))
        throw new Error("Invalid theme token: " + key);
      rules.push("  --ob-" + prefix + key + ": " + value + ";");
    }
  }
  return rules.join("\n");
}
