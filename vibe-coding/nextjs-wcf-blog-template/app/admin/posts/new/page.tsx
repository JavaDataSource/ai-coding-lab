import { prisma } from "@/lib/prisma";
import PostEditor from "@/components/posts/PostEditor";
import { usePostActions } from "@/app/admin/posts/actions";

// T029 — admin post new page (FR-010/FR-041).
export const dynamic = "force-dynamic";

export default async function NewPostPage() {
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true } }),
    prisma.tag.findMany({ select: { id: true, name: true } }),
  ]);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">New article</h1>
      <NewPostEditor categories={categories} tags={tags} />
    </div>
  );
}

function NewPostEditor({
  categories,
  tags,
}: {
  categories: { id: string; name: string }[];
  tags: { id: string; name: string }[];
}) {
  const onSubmit = usePostActions();
  return (
    <PostEditor
      categories={categories}
      tags={tags}
      onSubmit={onSubmit}
      submitLabel="Create article"
    />
  );
}
