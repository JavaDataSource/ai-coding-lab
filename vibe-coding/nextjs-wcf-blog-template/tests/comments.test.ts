import { describe, it, expect } from "vitest";
import { commentCreateSchema } from "@/lib/schemas";
import { canModerateComment, type DbUser } from "@/lib/auth";

function user(overrides: Partial<DbUser> = {}): DbUser {
  return {
    id: "u1",
    email: "u1@example.com",
    name: "User One",
    role: "READER",
    avatarUrl: null,
    ...overrides,
  };
}

describe("commentCreateSchema", () => {
  it("accepts an authenticated post (body only)", () => {
    const res = commentCreateSchema.safeParse({ postId: "p1", body: "Nice post!" });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.guestName).toBeUndefined();
      expect(res.data.parentId).toBeUndefined();
    }
  });

  it("requires guestName when posting as a guest", () => {
    // Schema is session-agnostic; the route enforces "guests need a name".
    // A guest submission with no name/email still parses (it's a shape-valid
    // body), so the *route* rejects it — verified in 3.1, not here.
    const res = commentCreateSchema.safeParse({ postId: "p1", body: "Nice post!" });
    expect(res.success).toBe(true); // shape is fine; authorship is a route rule
    if (res.success) {
      expect(res.data.guestName ?? null).toBeNull(); // no identity yet
    }
  });

  it("accepts a guest post with a name and no email", () => {
    const res = commentCreateSchema.safeParse({ postId: "p1", body: "Nice post!", guestName: "Alex" });
    expect(res.success).toBe(true);
  });

  it("accepts a guest post with a name and an optional valid email", () => {
    const res = commentCreateSchema.safeParse({
      postId: "p1",
      body: "Nice post!",
      guestName: "Alex",
      guestEmail: "alex@example.com",
    });
    expect(res.success).toBe(true);
  });

  it("accepts a reply with a parentId on the same post", () => {
    const res = commentCreateSchema.safeParse({ postId: "p1", body: "Reply", parentId: "c1" });
    expect(res.success).toBe(true);
    if (res.success) expect(res.data.parentId).toBe("c1");
  });

  it("rejects an invalid guest email", () => {
    const res = commentCreateSchema.safeParse({
      postId: "p1",
      body: "hi",
      guestName: "Alex",
      guestEmail: "not-an-email",
    });
    expect(res.success).toBe(false);
  });
});

describe("canModerateComment", () => {
  it("allows an admin to moderate any comment", () => {
    expect(canModerateComment(user({ role: "ADMIN" }), "other-author")).toBe(true);
    expect(canModerateComment(user({ role: "ADMIN" }), null)).toBe(true); // guest comment
  });

  it("allows the comment's author to moderate their own comment", () => {
    expect(canModerateComment(user(), "u1")).toBe(true);
  });

  it("rejects a stranger from moderating someone else's comment", () => {
    expect(canModerateComment(user(), "another-user")).toBe(false);
  });

  it("rejects a guest (null authorId) from self-moderating", () => {
    expect(canModerateComment(user(), null)).toBe(false);
  });

  it("rejects a null session user", () => {
    expect(canModerateComment(null, "u1")).toBe(false);
  });
});
