import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import { inspectLocalCover, renderSocialCover } from "./cover-assets";

const roots: string[] = [];
afterEach(async () => { await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true }))); });
async function fixture() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "openblog-cover-assets-"));
  roots.push(root);
  const publicDir = path.join(root, "public");
  await fs.mkdir(publicDir);
  await fs.writeFile(path.join(publicDir, "cover.svg"), '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="blue"/></svg>');
  return { root, publicDir };
}

describe("local cover assets", () => {
  it("reads actual source dimensions and generates an actual 1200×630 PNG without altering the source", async () => {
    const { publicDir } = await fixture();
    const before = await fs.readFile(path.join(publicDir, "cover.svg"));
    expect(await inspectLocalCover("/cover.svg?version=1", publicDir)).toMatchObject({ width: 300, height: 200, format: "svg" });
    const output = await renderSocialCover("/cover.svg", publicDir);
    expect(await sharp(output).metadata()).toMatchObject({ width: 1200, height: 630, format: "png" });
    expect(await fs.readFile(path.join(publicDir, "cover.svg"))).toEqual(before);
    const pixel = await sharp(output).extract({ left: 0, top: 0, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
    expect([...pixel]).toEqual([255, 255, 255]); // Contain adds padding instead of cropping artwork.
  });
  it("fails missing, corrupt and oversized local resources", async () => {
    const { publicDir } = await fixture();
    await expect(inspectLocalCover("/missing.png", publicDir)).rejects.toThrow(/not found/);
    await fs.writeFile(path.join(publicDir, "bad.png"), "not an image");
    await expect(inspectLocalCover("/bad.png", publicDir)).rejects.toThrow();
    await fs.writeFile(path.join(publicDir, "large.png"), Buffer.alloc(21 * 1024 * 1024));
    await expect(inspectLocalCover("/large.png", publicDir)).rejects.toThrow(/20 MiB/);
  });
  it("rejects traversal and public-directory symlink escapes", async () => {
    const { root, publicDir } = await fixture();
    await expect(inspectLocalCover("/%2e%2e/private.png", publicDir)).rejects.toThrow(/inside public/);
    await expect(inspectLocalCover("//example.com/image.png", publicDir)).rejects.toThrow();
    const outside = path.join(root, "outside");
    await fs.mkdir(outside);
    await fs.writeFile(path.join(outside, "image.svg"), await fs.readFile(path.join(publicDir, "cover.svg")));
    await fs.symlink(outside, path.join(publicDir, "linked"), process.platform === "win32" ? "junction" : "dir");
    await expect(inspectLocalCover("/linked/image.svg", publicDir)).rejects.toThrow(/symlink/);
  });
  it("never fetches remote URLs or reports remote dimensions as verified", async () => {
    expect(await inspectLocalCover("https://example.com/cover.png")).toBeUndefined();
    await expect(renderSocialCover("https://example.com/cover.png")).rejects.toThrow(/not fetched/);
  });
});
