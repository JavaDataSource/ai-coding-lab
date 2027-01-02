import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CommentList from "@/components/comments/CommentList";

// Stub the session hook so we can control who the viewer is.
const useSessionMock = vi.fn();
vi.mock("next-auth/react", () => ({
  useSession: (...args: unknown[]) => useSessionMock(...args),
}));

type CommentListNodeType = {
  id: string;
  body: string;
  createdAt: string;
  hidden: boolean;
  parentId: string | null;
  author: { name: string; avatarUrl: string | null; authorId: string | null; guestEmail: string | null };
  replies: CommentListNodeType[];
};

const topLevel: CommentListNodeType = {
  id: "c1",
  body: "Top comment",
  createdAt: new Date().toISOString(),
  hidden: false,
  parentId: null,
  author: { name: "Owner", avatarUrl: null, authorId: "u1", guestEmail: null },
  replies: [
    {
      id: "c2",
      body: "Nested reply",
      createdAt: new Date().toISOString(),
      hidden: false,
      parentId: "c1",
      author: { name: "Alex", avatarUrl: null, authorId: null, guestEmail: null }, // guest
      replies: [],
    },
  ],
};

// Mock the comment fetch to return a single top-level comment with one reply.
function mockCommentsFetch(data: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => data,
    }) as any
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("CommentList", () => {
  it("renders nested replies and marks guests", async () => {
    mockCommentsFetch({
      items: [topLevel],
      nextCursor: null,
    });
    (useSessionMock as any).mockReturnValue({ data: { user: { id: "u2" } } });

    render(<CommentList postId="p1" isAdmin={false} />);
    await screen.findByText("Top comment");
    // Nested reply is visible.
    await waitFor(() => expect(screen.getByText("Nested reply")).toBeTruthy());
    // Guest author is flagged.
    expect(screen.getByText("(guest)")).toBeTruthy();
  });

  it("hides the delete control for a non-author, non-admin viewer", async () => {
    mockCommentsFetch({ items: [topLevel], nextCursor: null });
    // Viewer is u2; top-level c1 is owned by u1 → no Hide/Delete on c1.
    (useSessionMock as any).mockReturnValue({ data: { user: { id: "u2" } } });

    render(<CommentList postId="p1" isAdmin={false} />);
    await screen.findByText("Top comment");
    await waitFor(() => expect(screen.queryByText("Delete")).toBeNull());
    expect(screen.queryByText("Hide")).toBeNull();
  });

  it("shows hide/delete controls to the comment's author", async () => {
    mockCommentsFetch({ items: [topLevel], nextCursor: null });
    (useSessionMock as any).mockReturnValue({ data: { user: { id: "u1" } } }); // owns c1

    render(<CommentList postId="p1" isAdmin={false} />);
    await screen.findByText("Top comment");
    await waitFor(() => expect(screen.getByText("Delete")).toBeTruthy());
  });

  it("loads more when a nextCursor is present", async () => {
    const secondPage = {
      items: [
        {
          ...topLevel,
          id: "c9",
          body: "Second page comment",
          replies: [],
        },
      ],
      nextCursor: "c9",
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [topLevel], nextCursor: "c1" }) })
      .mockResolvedValueOnce({ ok: true, json: async () => secondPage });
    vi.stubGlobal("fetch", fetchMock as any);
    (useSessionMock as any).mockReturnValue({ data: null });

    render(<CommentList postId="p1" isAdmin={false} />);
    await screen.findByText("Load more");
    fireEvent.click(await screen.findByText("Load more"));
    await waitFor(() => expect(screen.getByText("Second page comment")).toBeTruthy());
  });
});
