import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/nextauth";
import { redirect } from "next/navigation";
import CommentModerationControls from "./_components/CommentModerationControls";

// Admin comments panel (FR-045): lists every comment (including hidden ones)
// across all posts with author and post title, plus hide/delete controls.
// Route-level admin guard lives in app/admin/layout.tsx; this adds a belt-and-
// braces check so the data query itself only runs for admins.
export const dynamic = "force-dynamic";

export default async function AdminComments() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (role !== "ADMIN") redirect("/admin");

  const comments = await prisma.comment.findMany({
    include: {
      author: { select: { name: true } },
      post: { select: { title: true, slug: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Comments</h1>
      {comments.length === 0 ? (
        <p className="text-gray-500">No comments yet.</p>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => {
            const authorName = c.author?.name ?? c.guestName ?? "Anonymous";
            const isGuest = c.authorId === null;
            return (
              <div key={c.id} className="rounded-lg border bg-white p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <span className="font-medium text-gray-700">{authorName}</span>
                      {isGuest && <span className="text-gray-400">(guest)</span>}
                      <time>{new Date(c.createdAt).toLocaleDateString()}</time>
                      {c.hidden && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">
                          hidden
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-800">{c.body}</p>
                    <p className="mt-1 truncate text-xs text-gray-400">
                      on “{c.post?.title}”
                    </p>
                  </div>
                  <CommentModerationControls commentId={c.id} hidden={c.hidden} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
