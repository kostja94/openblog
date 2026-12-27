import { searchDocuments } from "@openblog/core";
import { getAllPosts } from "@/lib/posts";
import { config } from "@/lib/openblog-config";

export const dynamic = "force-static";

export function GET() {
  if (!config.discovery?.search) return new Response(null, { status: 404 });
  const json = JSON.stringify(searchDocuments(getAllPosts()));
  const budget = config.discovery.maxSearchBytes;
  if (budget !== undefined && (!Number.isSafeInteger(budget) || budget < Buffer.byteLength(json)))
    throw new Error("Search index exceeds discovery.maxSearchBytes");
  return new Response(json, { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
