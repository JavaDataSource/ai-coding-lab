"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import type { CommentNode } from "./types";

// Comment list (US5, FR-045): nested reply tree, guest author display,
// per-comment hide/delete for admins and their own comments, and load-more
// pagination. Data is fetched from GET /api/comments?postId= so pagination
// and nested replies work client-side.
interface CommentListProps {
  postId: string;
  isAdmin: boolean;
}

const PAGE_SIZE = 20;

export default function CommentList({ postId, isAdmin }: CommentListProps) {
  const { data: session } = useSession();
  const currentUserId = (session?.user as { id?: string } | undefined)?.id ?? null;

  const [items, setItems] = useState<CommentNode[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(
    async (cursor?: string) => {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({ postId, limit: String(PAGE_SIZE) });
        if (cursor) qs.set("cursor", cursor);
        const res = await fetch(`/api/comments?${qs.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error?.message ?? "Could not load comments.");
          return;
        }
        // First page replaces; subsequent pages append.
        setItems((prev) => (cursor ? [...prev, ...data.items] : data.items));
        setNextCursor(data.nextCursor ?? null);
      } finally {
        setLoading(false);
      }
    },
    [postId]
  );

  useEffect(() => {
    setItems([]);
    setNextCursor(null);
    void fetchPage();
  }, [fetchPage]);

  // Local removal so a moderated comment disappears immediately.
  function removeLocal(id: string) {
    setItems((prev) => prev.filter((c) => c.id !== id));
  }

  async function moderate(id: string, action: "hide" | "delete") {
    const method = action === "delete" ? "DELETE" : "PATCH";
    await fetch(`/api/comments/${id}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: action === "hide" ? JSON.stringify({ hidden: true }) : undefined,
    });
    removeLocal(id);
  }

  // Who can moderate a given node? An admin, or the author (account user).
  // Guests (author.authorId === null) are never self-moderable.
  function canModerate(node: CommentNode) {
    if (isAdmin) return true;
    return node.author.authorId !== null && node.author.authorId === currentUserId;
  }

  function renderNode(node: CommentNode) {
    return (
      <div key={node.id} className="border-l-2 border-gray-200 pl-3">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          {node.author.avatarUrl ? (
            <img src={node.author.avatarUrl} alt="" className="h-5 w-5 rounded-full" />
          ) : (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-200 text-[10px] font-bold">
              {node.author.name.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="font-medium text-gray-700">
            {node.author.name}
            {!node.author.authorId && <span className="ml-1 text-gray-400">(guest)</span>}
          </span>
          <time>{new Date(node.createdAt).toLocaleDateString()}</time>
        </div>
        <p className="mt-1 whitespace-pre-wrap text-sm">{node.body}</p>
        {canModerate(node) && (
          <div className="mt-1 flex gap-3 text-xs text-gray-400">
            <button type="button" onClick={() => moderate(node.id, "hide")} className="hover:text-red-600">
              Hide
            </button>
            <button type="button" onClick={() => moderate(node.id, "delete")} className="hover:text-red-600">
              Delete
            </button>
          </div>
        )}
        {node.replies.length > 0 && (
          <div className="mt-3 space-y-4">{node.replies.map(renderNode)}</div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-700">Comments ({items.length})</h3>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {items.length === 0 && !error ? (
        <p className="text-sm text-gray-400">No comments yet.</p>
      ) : (
        items.map(renderNode)
      )}
      {nextCursor && (
        <button
          type="button"
          onClick={() => void fetchPage(nextCursor)}
          disabled={loading}
          className="text-sm text-blue-600 hover:underline disabled:opacity-50"
        >
          {loading ? "Loading…" : "Load more"}
        </button>
      )}
    </div>
  );
}
