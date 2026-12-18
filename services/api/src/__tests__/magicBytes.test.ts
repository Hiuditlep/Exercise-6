// services/api/src/__tests__/magicBytes.test.ts
import { describe, expect, it } from "vitest";
import { detectImageMimeFromBytes } from "../utils/magicBytes.js";

describe("Ex 1.2 binary magic bytes hardening", () => {
  it("detects valid PNG signature", () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(detectImageMimeFromBytes(png)).toBe("image/png");
  });

  it("rejects executable MZ bytes masquerading as an image", () => {
    const exe = Buffer.from(
      "MZ\x90\x00\x03\x00\x00\x00fakeimage1234",
      "binary",
    );
    expect(detectImageMimeFromBytes(exe)).toBeNull();
  });
});
