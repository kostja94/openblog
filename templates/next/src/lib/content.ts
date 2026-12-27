import { createEditions } from "@openblog/content/local-md";
import { config, sourceConfig } from "@/lib/openblog-config";

export const catalog = createEditions(sourceConfig, process.cwd(), process.env.NODE_ENV !== "development");
const current = catalog.editions.find(entry => entry.locale === config.site.locale)!;
export const CONTENT_DIR = current.contentDir;
export const content = current.content;
