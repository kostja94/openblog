import { expect, test } from "vitest";
import { parseArgs } from "./parse-args";

test.each([
  ["--dir", "--no-install"], ["--dir="], ["--dir"], ["--preset", "--dir", "foo"],
  ["--preset= "], ["one", "two"], ["one", "--dir=two"], ["--dir", "one", "two"],
])("rejects malformed scaffold arguments %s", (...args) => {
  expect(() => parseArgs(args)).toThrow();
});

test("keeps the no-install switch and Unicode path", () => {
  expect(parseArgs(["--dir", "中文 路径/demo", "--preset=minimal", "--no-install"]))
    .toEqual({ dir: "中文 路径/demo", install: false, preset: "minimal" });
});
