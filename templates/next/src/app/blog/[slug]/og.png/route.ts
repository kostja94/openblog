import { getAllPosts, getPostBySlug } from "@/lib/posts";
import { renderSocialCover, SOCIAL_IMAGE } from "@/lib/cover-assets";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().filter((post) => post.coverImage?.startsWith("/")).map(({ slug }) => ({ slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post?.coverImage?.startsWith("/")) return new Response("Not found", { status: 404 });
  const bytes = await renderSocialCover(post.coverImage);
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": SOCIAL_IMAGE.type, "Cache-Control": "public, max-age=3600" },
  });
}
