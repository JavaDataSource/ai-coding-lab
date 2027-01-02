"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Hide/delete controls for a single comment in the admin panel. Hiding is
// reversible (PATCH hidden:true); delete is permanent (DELETE).
interface Props {
  commentId: string;
  hidden: boolean;
}

export default function CommentModerationControls({ commentId, hidden }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function moderate(action: "hide" | "delete") {
    setBusy(true);
    const method = action === "delete" ? "DELETE" : "PATCH";
    const res = await fetch(`/api/comments/${commentId}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body:
        action === "delete"
          ? undefined
          : JSON.stringify({ hidden: !hidden }),
    });
    setBusy(false);
    if (res.ok) router.refresh(); // re-run the server component that owns the list
  }

  return (
    <div className="flex shrink-0 gap-3 text-xs">
      <button
        type="button"
        onClick={() => moderate("hide")}
        disabled={busy}
        className="text-red-600 hover:underline disabled:opacity-50"
      >
        {hidden ? "Unhide" : "Hide"}
      </button>
      <button
        type="button"
        onClick={() => moderate("delete")}
        disabled={busy}
        className="text-red-600 hover:underline disabled:opacity-50"
      >
        Delete
      </button>
    </div>
  );
}
