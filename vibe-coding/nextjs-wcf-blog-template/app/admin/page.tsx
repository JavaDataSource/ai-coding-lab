import { prisma } from "@/lib/prisma";
import Link from "next/link";

// T035 — admin dashboard (FR-040, SC-004).
export const dynamic = "force-dynamic"; // stats must be live, never cached

export default async function Dashboard() {
  const [totalPosts, viewsAgg, totalUsers, published, drafts, archived, totalCategories, totalTags, totalComments] =
    await prisma.$transaction([
      prisma.post.count(),
      prisma.post.aggregate({ _sum: { viewCount: true } }),
      prisma.user.count(),
      prisma.post.count({ where: { status: "PUBLISHED" } }),
      prisma.post.count({ where: { status: "DRAFT" } }),
      prisma.post.count({ where: { status: "ARCHIVED" } }),
      prisma.category.count(),
      prisma.tag.count(),
      prisma.comment.count(),
    ]);

  const cards = [
    { label: "Total articles", value: totalPosts, href: "/admin/posts" },
    { label: "Total views", value: viewsAgg._sum.viewCount ?? 0, href: undefined },
    { label: "Published", value: published, href: "/admin/posts" },
    { label: "Drafts", value: drafts, href: "/admin/posts" },
    { label: "Archived", value: archived, href: "/admin/posts" },
    { label: "Users", value: totalUsers, href: "/admin/users" },
    { label: "Categories", value: totalCategories, href: "/admin/categories" },
    { label: "Tags", value: totalTags, href: "/admin/tags" },
    { label: "Comments", value: totalComments, href: "/admin/comments" },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border bg-white p-4">
            {c.href ? (
              <Link href={c.href} className="block">
                <StatCard {...c} />
              </Link>
            ) : (
              <StatCard {...c} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-3xl font-bold text-gray-900">{value.toLocaleString()}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-gray-500">{label}</div>
    </div>
  );
}
