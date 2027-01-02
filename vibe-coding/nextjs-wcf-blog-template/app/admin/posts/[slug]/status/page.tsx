import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { PostStatusToggle } from "@/app/admin/posts/StatusToggle";

// T035 — admin post status toggle page (FR-012/FR-013, T028).
export const dynamic = "force-dynamic";

export default async function PostStatusPage({ params }: { params: { slug: string } }) {
  const post = await prisma.post.findUnique({ where: { slug: params.slug }, select: { status: true } });
  if (!post) notFound();

  return (
    <div className="max-w-md">
      <h1 className="mb-4 text-2xl font-bold">Set article status</h1>
      <PostStatusToggle slug={params.slug} current={post.status} />
    </div>
  );
}
