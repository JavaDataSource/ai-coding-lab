"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// T035 — status toggle client component (FR-013, PATCH /api/posts/[slug]/status).
export function PostStatusToggle({
  slug,
  current,
}: {
  slug: string;
  current: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function setStatus(status: string) {
    setError(null);
    setLoading(true);
    const res = await fetch(`/api/posts/${slug}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error?.message ?? "Update failed.");
      return;
    }
    router.push("/admin/posts");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Current status: <span className="font-medium">{current}</span>
      </p>
      <div className="flex gap-2">
        {(["DRAFT", "PUBLISHED", "ARCHIVED"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            disabled={loading || s === current}
            className={`rounded px-4 py-2 text-sm ${
              s === current ? "bg-blue-600 text-white" : "bg-gray-100 hover:bg-gray-200"
            } disabled:opacity-40`}
          >
            {s}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
