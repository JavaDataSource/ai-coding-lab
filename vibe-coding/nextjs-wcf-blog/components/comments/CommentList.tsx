"use client";

import { useState } from "react";

// T025/T039 — comment list (US5, FR-045).
// Shows non-hidden comments; admins can hide/delete.

interface Comment {
  id: string;
  body: string;
  createdAt: string;
  author: { name: string; avatarUrl?: string | null };
}

interface CommentListProps {
  comments: Comment[];
  isAdmin: boolean;
}

export default function CommentList({ comments, isAdmin }: CommentListProps) {
  const [local, setLocal] = useState(comments);

  async function moderate(id: string, action: "hide" | "delete") {
    await fetch(`/api/comments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: action === "hide" ? JSON.stringify({ hidden: true }) : undefined,
    });
    if (action === "delete") {
      await fetch(`/api/comments/${id}`, { method: "DELETE" });
    }
    setLocal((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-700">
        Comments ({local.length})
      </h3>
      {local.length === 0 ? (
        <p className="text-sm text-gray-400">No comments yet.</p>
      ) : (
        local.map((c) => (
          <div key={c.id} className="border-l-2 border-gray-200 pl-3">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="font-medium text-gray-700">{c.author.name}</span>
              <time>{new Date(c.createdAt).toLocaleDateString()}</time>
            </div>
            <p className="mt-1 text-sm">{c.body}</p>
            {isAdmin && (
              <div className="mt-1 flex gap-3 text-xs text-gray-400">
                <button
                  type="button"
                  onClick={() => moderate(c.id, "hide")}
                  className="hover:text-red-600"
                >
                  Hide
                </button>
                <button
                  type="button"
                  onClick={() => moderate(c.id, "delete")}
                  className="hover:text-red-600"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
