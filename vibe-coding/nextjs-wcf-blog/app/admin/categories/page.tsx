import { prisma } from "@/lib/prisma";
import { CategoryManager } from "@/app/admin/categories/CategoryManager";

// T035 — admin category manager (FR-022/FR-024a, T032).
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { posts: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Categories</h1>
      <CategoryManager
        initial={categories.map((c) => ({ id: c.id, name: c.name, inUse: c._count.posts > 0 }))}
      />
    </div>
  );
}
