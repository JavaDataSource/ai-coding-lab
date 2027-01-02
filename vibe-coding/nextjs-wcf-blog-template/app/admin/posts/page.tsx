import { prisma } from "@/lib/prisma";
import Link from "next/link";

// T035 — admin post list (FR-041).
export const dynamic = "force-dynamic";

export default async function AdminPosts() {
  const posts = await prisma.post.findMany({
    include: { author: { select: { name: true } }, category: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Articles</h1>
        <Link
          href="/admin/posts/new"
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          New article
        </Link>
      </div>
      {posts.length === 0 ? (
        <p className="text-gray-500">No articles yet.</p>
      ) : (
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-gray-100 text-left">
              <th className="px-3 py-2">Title</th>
              <th className="px-3 py-2">Author</th>
              <th className="px-3 py-2">Category</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Views</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.id} className="border-b hover:bg-gray-50">
                <td className="px-3 py-2 font-medium">{p.title}</td>
                <td className="px-3 py-2 text-gray-600">{p.author.name}</td>
                <td className="px-3 py-2 text-gray-600">{p.category.name}</td>
                <td className="px-3 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      p.status === "PUBLISHED"
                        ? "bg-green-100 text-green-700"
                        : p.status === "DRAFT"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-3 py-2 text-gray-600">{p.viewCount}</td>
                <td className="px-3 py-2">
                  <Link href={`/admin/posts/${p.slug}`} className="text-blue-600 hover:underline">
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
