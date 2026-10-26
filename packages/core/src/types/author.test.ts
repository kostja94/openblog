import { describe, expect, it } from "vitest";
import { authorProfileSchema } from "./author";

describe("public author profiles", () => {
  const profile = { id: "writer", slug: "writer-profile", name: "A real name", type: "Person" };
  it("allows a minimal profile without manufacturing credentials", () => {
    expect(authorProfileSchema.parse(profile)).toEqual(profile);
  });
  it("rejects unsafe links, invalid LinkedIn destinations, and undefined identity kinds", () => {
    for (const fields of [{ sameAs: ["javascript:alert(1)"] }, { linkedin: "https://linkedin.com.evil.test/person" }, { avatar: "//evil.test/avatar" }, { type: "AI" }]) {
      expect(authorProfileSchema.safeParse({ ...profile, ...fields }).success).toBe(false);
    }
  });
});
