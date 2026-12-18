// apps/web/src/__tests__/feedUtils.test.ts
import { describe, expect, it } from "vitest";
import { buildAvatarFormData, mergePostDelta } from "../lib/feedUtils";
import { LoginSchema } from "../lib/schemas";

describe("Ex 0.1 & 0.2 bug reproduction tests", () => {
  it("merges Pusher delta payloads without duplicating _id", () => {
    const initial = [
      {
        _id: "p1",
        authorUid: "u1",
        mediaUrl: "https://cdn.example.com/1.png",
        caption: "Old caption",
        createdAt: "2026-12-18T01:00:00.000Z",
      },
    ];
    const updated = { ...initial[0]!, caption: "Updated caption" };
    const result = mergePostDelta(initial, updated);
    expect(result).toHaveLength(1);
    expect(result[0]?.caption).toBe("Updated caption");
  });

  it("rejects weak passwords via Zod LoginSchema", () => {
    const parsed = LoginSchema.safeParse({
      email: "student@uit.edu.vn",
      password: "123",
    });
    expect(parsed.success).toBe(false);
  });

  it("creates native browser FormData instance for file uploads", () => {
    const file = new File(["abc"], "avatar.png", { type: "image/png" });
    const fd = buildAvatarFormData(file);
    expect(fd).toBeInstanceOf(FormData);
    expect(fd.get("avatar")).toBeTruthy();
  });
});
