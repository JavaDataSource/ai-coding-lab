import Link from "next/link";
import { notFound } from "next/navigation";
import PostEditor, { type PostFormValues } from "@/components/posts/PostEditor";
import { usePostActions } from "@/app/admin/posts/actions";
import { prisma } from "@/lib/prisma";

// T029 — admin post edit page (FR-006/FR-012/FR-013, SC-003).
export const dynamic = "force-dynamic";

export default async function EditPostPage({ params }: { params: { slug: string } }) {
  const post = await prisma.post.findUnique({
    where: { slug: params.slug },
    include: { tags: { include: { tag: { select: { id: true } } } } },
  });
  if (!post) notFound();

  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true } }),
    prisma.tag.findMany({ select: { id: true, name: true } }),
  ]);

  const initial: Partial<PostFormValues> = {
    title: post.title,
    content: post.content,
    summary: post.summary ?? "",
    coverImage: post.coverImage ?? "",
    categoryId: post.categoryId,
    tagIds: post.tags.map((t) => t.tag.id),
    seoTitle: post.seoTitle ?? "",
    seoDescription: post.seoDescription ?? "",
    seoImage: post.seoImage ?? "",
    status: post.status,
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Edit article</h1>
        <Link href="/admin/posts" className="text-sm text-blue-600 hover:underline">
          ← Back to list
        </Link>
      </div>
      <EditPostEditor
        slug={post.slug}
        initial={initial}
        categories={categories}
        tags={tags}
      />
    </div>
  );
}

function EditPostEditor({
  slug,
  initial,
  categories,
  tags,
}: {
  slug: string;
  initial: Partial<PostFormValues>;
  categories: { id: string; name: string }[];
  tags: { id: string; name: string }[];
}) {
  const onSubmit = usePostActions(slug);
  return <PostEditor initial={initial} categories={categories} tags={tags} onSubmit={onSubmit} submitLabel="Save changes" />;
}
