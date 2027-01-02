import { describe, it, expect, vi, beforeEach } from "vitest";

// The prisma mock is re-exported under the name `prismaMock` by the factory
// below. This ambient declaration lets the import type-check even though the
// real @/lib/prisma module doesn't export that symbol at runtime.
declare module "@/lib/prisma" {
  export const prismaMock: Record<string, any>;
}

// Mock the Prisma data-access layer so the route handlers can be exercised
// without a live database (none is reachable in this environment).
// The factory re-exports the mock object so tests can configure it directly.
vi.mock("@/lib/prisma", () => {
  const prismaMock: Record<string, any> = {
    post: { findUnique: vi.fn() },
    comment: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), findUnique: vi.fn() },
  };
  return { prisma: prismaMock, prismaMock };
});

// Stub the Next Response/Request helpers we touch.
vi.mock("next/server", () => ({
  NextResponse: class {
    static json(body: unknown, init?: { status?: number }) {
      return { body, status: init?.status ?? 200 };
    }
    body: unknown;
    status: number;
    constructor(body: unknown, init?: { status?: number }) {
      this.body = body;
      this.status = init?.status ?? 200;
    }
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

// Stub auth so we control the session user per test.
vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...actual,
    getCurrentUser: vi.fn(),
  };
});

// Static imports now resolve against the mocks above.
import { POST, GET } from "@/app/api/comments/route";
import { PATCH, DELETE } from "@/app/api/comments/[id]/route";
import { getCurrentUser } from "@/lib/auth";
import { prismaMock } from "@/lib/prisma";

function sessionUser(role = "READER") {
  return { id: "u1", email: "u1@example.com", name: "User One", role, avatarUrl: null } as any;
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("POST /api/comments", () => {
  it("accepts a guest comment with a display name", async () => {
    (getCurrentUser as any).mockResolvedValue(null); // no session → guest
    prismaMock.post.findUnique.mockResolvedValue({ id: "p1", slug: "my-post", status: "PUBLISHED" });
    prismaMock.comment.create.mockResolvedValue({
      id: "c1",
      postId: "p1",
      authorId: null,
      guestName: "Alex",
      guestEmail: null,
      body: "Nice post!",
      parentId: null,
      hidden: false,
      replies: [],
    });

    const res = await POST(
      new Request("http://localhost/api/comments", {
        method: "POST",
        body: JSON.stringify({ postId: "p1", body: "Nice post!", guestName: "Alex" }),
      })
    );
    expect((res as any).status).toBe(201);
    expect(prismaMock.comment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ authorId: null, guestName: "Alex", guestEmail: null }),
      })
    );
  });

  it("rejects a guest submission with no display name", async () => {
    (getCurrentUser as any).mockResolvedValue(null);
    const res = await POST(
      new Request("http://localhost/api/comments", {
        method: "POST",
        body: JSON.stringify({ postId: "p1", body: "No name." }),
      })
    );
    expect((res as any).status).toBe(400);
  });

  it("rejects a cross-post reply (parent on a different post)", async () => {
    (getCurrentUser as any).mockResolvedValue(sessionUser());
    prismaMock.post.findUnique.mockResolvedValue({ id: "p1", slug: "my-post", status: "PUBLISHED" });
    prismaMock.comment.findFirst.mockResolvedValue(null); // parent not on this post

    const res = await POST(
      new Request("http://localhost/api/comments", {
        method: "POST",
        body: JSON.stringify({ postId: "p1", body: "Reply", parentId: "other-post-comment" }),
      })
    );
    expect((res as any).status).toBe(400);
  });

  it("rejects an unknown parent id", async () => {
    (getCurrentUser as any).mockResolvedValue(sessionUser());
    prismaMock.post.findUnique.mockResolvedValue({ id: "p1", slug: "my-post", status: "PUBLISHED" });
    prismaMock.comment.findFirst.mockResolvedValue(null);

    const res = await POST(
      new Request("http://localhost/api/comments", {
        method: "POST",
        body: JSON.stringify({ postId: "p1", body: "Reply", parentId: "does-not-exist" }),
      })
    );
    expect((res as any).status).toBe(400);
  });
});

describe("PATCH /api/comments/[id] (moderation matrix)", () => {
  it("allows an author to delete their own comment", async () => {
    (getCurrentUser as any).mockResolvedValue(sessionUser("READER"));
    prismaMock.comment.findUnique.mockResolvedValue({
      id: "c1",
      authorId: "u1",
      post: { slug: "my-post" },
    });
    (prismaMock.comment as any).delete = vi.fn().mockResolvedValue({});

    const res = await DELETE(
      new Request("http://localhost/api/comments/c1", { method: "DELETE" }) as any,
      { params: { id: "c1" } }
    );
    expect((res as any).status).toBe(204);
    expect(prismaMock.comment.delete).toHaveBeenCalled();
  });

  it("rejects a non-admin stranger from moderating another's comment", async () => {
    (getCurrentUser as any).mockResolvedValue(sessionUser("READER"));
    prismaMock.comment.findUnique.mockResolvedValue({
      id: "c1",
      authorId: "someone-else",
      post: { slug: "my-post" },
    });

    const res = await PATCH(
      new Request("http://localhost/api/comments/c1", {
        method: "PATCH",
        body: JSON.stringify({ hidden: true }),
      }) as any,
      { params: { id: "c1" } }
    );
    expect((res as any).status).toBe(403);
  });

  it("rejects a guest-attributed comment being moderated by a non-author", async () => {
    // Guest comment (authorId null): only an admin may moderate.
    (getCurrentUser as any).mockResolvedValue(sessionUser("READER"));
    prismaMock.comment.findUnique.mockResolvedValue({
      id: "c1",
      authorId: null, // guest
      post: { slug: "my-post" },
    });

    const res = await PATCH(
      new Request("http://localhost/api/comments/c1", {
        method: "PATCH",
        body: JSON.stringify({ hidden: true }),
      }) as any,
      { params: { id: "c1" } }
    );
    expect((res as any).status).toBe(403);
  });

  it("allows an admin to hide a guest comment", async () => {
    (getCurrentUser as any).mockResolvedValue(sessionUser("ADMIN"));
    prismaMock.comment.findUnique.mockResolvedValue({
      id: "c1",
      authorId: null, // guest
      post: { slug: "my-post" },
    });
    prismaMock.comment.update = vi.fn().mockResolvedValue({ id: "c1", hidden: true });

    const res = await PATCH(
      new Request("http://localhost/api/comments/c1", {
        method: "PATCH",
        body: JSON.stringify({ hidden: true }),
      }) as any,
      { params: { id: "c1" } }
    );
    expect((res as any).status).toBe(200);
    expect(prismaMock.comment.update).toHaveBeenCalled();
  });
});
