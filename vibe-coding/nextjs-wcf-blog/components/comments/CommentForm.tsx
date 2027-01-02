"use client";

import { useState, FormEvent } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

// T025/T039 — comment form (US5, FR-045).
// Signed-in readers can post; admins see moderation controls.

interface CommentFormProps {
  postId: string;
  isAdmin: boolean;
}

export default function CommentForm({ postId, isAdmin }: CommentFormProps) {
  const { status } = useSession();
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId, body }),
      });
      if (res.ok) {
        setBody("");
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error?.message ?? "Could not post comment.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (status !== "authenticated") {
    return (
      <p className="text-sm text-gray-500">
        <a href="/login" className="text-blue-600 hover:underline">
          Sign in
        </a>{" "}
        to join the conversation.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor="comment-body" className="block text-sm font-medium">
        Leave a comment
      </label>
      <textarea
        id="comment-body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        className="w-full rounded border border-gray-300 p-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
        required
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? "Posting…" : "Post comment"}
      </button>
      {isAdmin && (
        <p className="text-xs text-gray-400">
          Admins can hide or delete comments from the admin panel.
        </p>
      )}
    </form>
  );
}
