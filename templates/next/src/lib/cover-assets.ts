import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const SOCIAL_IMAGE = { width: 1200, height: 630, type: "image/png" } as const;
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;

export async function inspectLocalCover(cover: string, publicDir = path.join(process.cwd(), "public")) {
  if (/^https?:\/\//i.test(cover)) return undefined;
  if (!cover.startsWith("/") || cover.startsWith("//")) throw new Error("Cover must be a root-local path or HTTP(S) URL");
  const root = await fs.realpath(publicDir);
  const pathname = decodeURIComponent(cover.split(/[?#]/)[0]!);
  const candidate = path.resolve(root, `.${pathname}`);
  const relative = path.relative(root, candidate);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) throw new Error("Cover path must remain inside public/");
  let file: string;
  // Social responses are prerendered; public assets must not trace the entire app into the server bundle.
  try { file = await fs.realpath(/* turbopackIgnore: true */ candidate); }
  catch { throw new Error(`Cover file not found: ${cover}`); }
  const actualRelative = path.relative(root, file);
  if (actualRelative.startsWith("..") || path.isAbsolute(actualRelative)) throw new Error("Cover symlink must remain inside public/");
  const stat = await fs.stat(/* turbopackIgnore: true */ file);
  if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error(`Cover must be an image file no larger than 20 MiB: ${cover}`);
  const bytes = await fs.readFile(/* turbopackIgnore: true */ file);
  const metadata = await sharp(bytes, { limitInputPixels: MAX_PIXELS }).metadata();
  if (!metadata.width || !metadata.height || !metadata.format) throw new Error(`Cannot read cover dimensions: ${cover}`);
  if (!new Set(["png", "jpeg", "webp", "gif", "avif", "heif", "svg"]).has(metadata.format)) throw new Error(`Unsupported cover format: ${metadata.format}`);
  if (metadata.width * metadata.height > MAX_PIXELS) throw new Error("Cover exceeds 40 megapixels");
  return { bytes, width: metadata.width, height: metadata.height, format: metadata.format,
    hasSvgText: metadata.format === "svg" && /<text(?:\s|>)/i.test(bytes.toString("utf8")),
  };
}

export async function renderSocialCover(cover: string, publicDir?: string) {
  const asset = await inspectLocalCover(cover, publicDir);
  if (!asset) throw new Error("Remote covers are not fetched or converted automatically");
  const png = await sharp(asset.bytes, { limitInputPixels: MAX_PIXELS })
    .rotate()
    .resize(SOCIAL_IMAGE.width, SOCIAL_IMAGE.height, { fit: "contain", background: "#ffffff" })
    .flatten({ background: "#ffffff" })
    .png()
    .toBuffer();
  if (png.byteLength > 5 * 1024 * 1024) throw new Error("Generated social image exceeds 5 MiB; simplify or compress the cover");
  return png;
}
