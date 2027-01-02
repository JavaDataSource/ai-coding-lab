import { prisma } from "@/lib/prisma";
import { TagManager } from "@/app/admin/tags/TagManager";

// T035 — admin tag manager (FR-023/FR-024, T033).
export const dynamic = "force-dynamic";

export default async function TagsPage() {
  const tags = await prisma.tag.findMany({
    include: { _count: { select: { posts: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Tags</h1>
      <TagManager initial={tags.map((t) => ({ id: t.id, name: t.name, inUse: t._count.posts > 0 }))} />
    </div>
  );
}
