"use client";

import { useState, FormEvent } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

// Comment form (US5, FR-045):
// - Signed-in users post with just a body.
// - Signed-out visitors get a name (+ optional email) field and can comment
//   as guests.
// - When `replyTo` is set the form posts a nested reply and shows a
//   "replying to <name>" hint.
interface CommentFormProps {
  postId: string;
  isAdmin: boolean;
  replyTo?: { id: string; name: string } | null;
}

export default function CommentForm({ postId, isAdmin, replyTo }: CommentFormProps) {
  const { status } = useSession();
  const router = useRouter();
  const [body, setBody] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isGuest = status !== "authenticated";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload: Record<string, string> = { postId, body };
      if (replyTo) payload.parentId = replyTo.id;
      if (isGuest) {
        payload.guestName = guestName;
        if (guestEmail) payload.guestEmail = guestEmail;
      }
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setBody("");
        setGuestName("");
        setGuestEmail("");
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error?.message ?? "Could not post comment.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      {replyTo ? (
        <p className="text-xs font-medium text-gray-500">
          Replying to <span className="text-gray-700">{replyTo.name}</span>
        </p>
      ) : (
        <label htmlFor="comment-body" className="block text-sm font-medium">
          {isGuest ? "Leave a comment as a guest" : "Leave a comment"}
        </label>
      )}
      <textarea
        id="comment-body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        className="w-full rounded border border-gray-300 p-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
        required
      />

      {isGuest && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Your name *"
            required
            className="rounded border border-gray-300 p-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <input
            type="email"
            value={guestEmail}
            onChange={(e) => setGuestEmail(e.target.value)}
            placeholder="Email (optional)"
            className="rounded border border-gray-300 p-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? "Posting…" : replyTo ? "Reply" : "Post comment"}
      </button>
      {isAdmin && (
        <p className="text-xs text-gray-400">Admins can hide or delete comments from the admin panel.</p>
      )}
    </form>
  );
}
