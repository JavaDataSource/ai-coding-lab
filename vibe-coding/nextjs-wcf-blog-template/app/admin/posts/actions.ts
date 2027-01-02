"use client";

import { useRouter } from "next/navigation";
import type { PostFormValues } from "@/components/posts/PostEditor";

// T029 — client hook that posts/patches a post and redirects.
// Used by both the new-post and edit-post admin pages.
export function usePostActions(slug?: string) {
  const router = useRouter();

  return async function onSubmit(values: PostFormValues) {
    if (slug) {
      const res = await fetch(`/api/posts/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error?.message ?? "Update failed.");
      }
      router.push("/admin/posts");
      router.refresh();
    } else {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error?.message ?? "Create failed.");
      }
      router.push("/admin/posts");
      router.refresh();
    }
  };
}
